import {
  describe,
  it,
  expect,
  expectTypeOf,
  beforeEach,
  afterEach,
  vi,
} from 'vite-plus/test'
import { useNs } from '@/composables/ns'

// The label is the only div in a splash, and the spinner the only i
const Selectors = { ns: '.ns', nsText: '.ns div', nsSpinner: '.ns i' }

const get = (selector: string) => document.querySelector(selector)
const getAll = (selector: string) => document.querySelectorAll(selector)
const div = (id?: string) => {
  const element: HTMLDivElement = document.createElement('div')
  if (id) {
    element.id = id
  }
  return element
}

describe('useNs', () => {
  let ns: ReturnType<typeof useNs>

  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = ''
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    ns = useNs()
  })

  describe('show', () => {
    it('returns null when the target container cannot be resolved', () => {
      const id = ns.show('Missing', '#does-not-exist')

      expect(id).toBeNull()
      expect(get(Selectors.ns)).toBeNull()
    })

    it('creates a new Nanosplash with text', () => {
      const id = ns.show('Loading...')
      const nsElement = get(Selectors.ns)
      const textElement = nsElement?.querySelector(Selectors.nsText)
      const spinnerElement = nsElement?.querySelector(Selectors.nsSpinner)

      expect(nsElement).toBeTruthy()
      expect(textElement?.textContent).toBe('Loading...')
      expect(spinnerElement).toBeTruthy()
      expect(typeof id).toBe('number')
    })

    it('keeps the spinner to the left of the text, also after recycling', () => {
      const container = div('container')
      document.body.append(container)
      ns.show('Step 1', container)
      ns.show('Step 2', container)
      const nsElement = container.querySelector(Selectors.ns)
      const [, firstChild, secondChild] = Array.from(nsElement?.children ?? [])

      expect(firstChild?.matches(Selectors.nsSpinner)).toBe(true)
      expect(secondChild?.matches(Selectors.nsText)).toBe(true)
      expect(secondChild?.textContent).toBe('Step 2')
    })

    describe('label change on a live splash', () => {
      type Call = {
        el: Element
        frames: Keyframe[] | PropertyIndexedKeyframes
        opts: KeyframeAnimationOptions | number
        cancel: () => void
        onfinish?: () => void
      }
      const proto = Element.prototype as { animate?: unknown }
      let calls: Call[]

      /** The running hide animations, which have a single target frame. */
      const exits = () => calls.filter((c) => !Array.isArray(c.frames))

      beforeEach(() => {
        calls = []
        proto.animate = function (
          this: Element,
          frames: Call['frames'],
          opts: Call['opts'],
        ) {
          const call: Call = { el: this, frames, opts, cancel: vi.fn() }
          calls.push(call)
          return call
        }
      })

      afterEach(() => {
        delete proto.animate
      })

      it('does nothing when the label is unchanged', () => {
        ns.show('A')
        calls = []
        ns.show('A')
        expect(calls).toEqual([])
      })

      it('writes the label at once and rises the pair in', () => {
        ns.show('A')
        const spinner = get(Selectors.nsSpinner)
        const text = get(Selectors.nsText)
        calls = []
        ns.show('B')

        expect(text?.textContent).toBe('B')
        const els = calls.map((c) => c.el)
        expect(els).toContain(spinner)
        expect(els).toContain(text)
        expect(calls[0]?.frames).toEqual([
          { opacity: 0, translate: '0 .6em' },
          {},
        ])
        // Same elements kept, so the spinner's arc never restarts
        expect(get(Selectors.nsSpinner)).toBe(spinner)
        expect(get(Selectors.nsText)).toBe(text)
      })

      it('ends on the latest of several rapid label changes', () => {
        ns.show('A')
        ns.show('B')
        ns.show('C')
        expect(get(Selectors.nsText)?.textContent).toBe('C')
      })

      it('works without motion where Element.animate is unavailable', () => {
        delete proto.animate
        const id = ns.show('A') as number
        ns.show('B')
        expect(get(Selectors.nsText)?.textContent).toBe('B')
        ns.hide(id)
        expect(get(Selectors.ns)).toBeNull()
      })

      it('swaps and hides instantly under prefers-reduced-motion', () => {
        vi.stubGlobal('matchMedia', () => ({ matches: true }))
        const id = useNs({ showDelay: 0 }).show('A') as number
        ns.show('B')
        for (const { opts } of calls)
          expect(opts).toMatchObject({ duration: 0 })
        ns.hide(id)
        expect(get(Selectors.ns)).toBeNull()
      })

      it('changes to the spinner alone when the new label is empty', () => {
        ns.show('A')
        ns.show()
        expect(get(Selectors.nsText)?.textContent).toBe('')
      })

      it('rises a label in on a spinner-only splash', () => {
        ns.show()
        calls = []
        ns.show('A')
        expect(calls).not.toEqual([])
        expect(get(Selectors.nsText)?.textContent).toBe('A')
      })

      it('fades the splash out before removing it', () => {
        const id = ns.show('A') as number
        ns.hide(id)

        expect(exits().map((c) => c.el)).toEqual([get(Selectors.ns)])
        expect(document.body.getAttribute('aria-busy')).toBe('true')

        exits()[0]?.onfinish?.()
        expect(get(Selectors.ns)).toBeNull()
        expect(document.body.hasAttribute('aria-busy')).toBe(false)
      })

      it('treats an animating-out splash as pending removal', () => {
        document.body.append(div('a'), div('b'))
        ns.show('A', '#a')
        ns.show('B', '#b')
        ns.hide() // A animates out
        ns.hide() // must target B
        expect(exits().map((c) => c.el)).toEqual([get('#a .ns'), get('#b .ns')])
      })

      it('re-show during the exit cancels it and keeps the splash', () => {
        const id = ns.show('A') as number
        ns.hide(id)
        expect(ns.show('A')).toBe(id)
        expect(exits()[0]?.cancel).toHaveBeenCalled()

        ns.hide(id) // the splash can leave again
        expect(exits().length).toBe(2)
      })

      it('forgets a splash that other code removed', () => {
        const id = ns.show('A') as number
        get(Selectors.ns)?.remove()
        ns.hide(id)
        exits()[0]?.onfinish?.()
        expect(ns.show('B')).not.toBe(id)
      })

      it('hides in the middle of a label change', () => {
        const id = ns.show('A') as number
        ns.show('B')
        ns.hide(id)
        exits()[0]?.onfinish?.()
        expect(get(Selectors.ns)).toBeNull()
      })

      it('keeps the splash invisible for showDelay', () => {
        useNs({ showDelay: 150 }).show('Wait')
        expect(calls[0]?.el).toBe(get(Selectors.ns))
        expect(calls[0]?.opts).toMatchObject({ delay: 150, fill: 'backwards' })
      })
    })

    it('creates a new Nanosplash without text', () => {
      const id = ns.show()
      const nsElement = get(Selectors.ns)
      const textElement = nsElement?.querySelector(Selectors.nsText)
      expect(nsElement).toBeTruthy()
      expect(textElement?.textContent).toBe('')
      expect(typeof id).toBe('number')
    })

    it('places Nanosplash inside a specified element', () => {
      const container = div('container')
      document.body.append(container)

      ns.show('Inside', '#container')
      const hostElement = container.querySelector(Selectors.ns)
      expect(hostElement).toBeTruthy()
    })

    it('reuses an existing Nanosplash in the same container', () => {
      const firstId = ns.show('A')
      const firstElement = get(Selectors.ns)

      const secondId = ns.show('B')

      const nsElements = getAll(Selectors.ns)
      expect(firstId).toBe(secondId)
      expect(get(Selectors.ns)).toBe(firstElement)
      expect(nsElements.length).toBe(1)
    })

    it('inserts the Nanosplash before existing children so it renders on top', () => {
      const container = div('container')
      const existingChild = div('existing')
      container.append(existingChild)
      document.body.append(container)

      ns.show('On top', '#container')

      expect(container.firstElementChild?.classList.contains('ns')).toBe(true)
      expect(container.lastElementChild).toBe(existingChild)
    })

    it('assigns unique ids even when calls happen within the same timestamp', () => {
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(123)

      const idA = ns.show('A')
      const idB = ns.show('B', document.createElement('div'))

      expect(idA).not.toBeNull()
      expect(idB).not.toBeNull()
      expect(idA).not.toBe(idB)

      nowSpy.mockRestore()
    })
  })

  describe('hide', () => {
    it('removes the oldest Nanosplash element (FIFO)', () => {
      document.body.append(div('a'), div('b'))
      ns.show('A', '#a')
      ns.show('B', '#b')
      expect(getAll(Selectors.ns).length).toBe(2)
      ns.hide()
      expect(getAll(Selectors.ns).length).toBe(1)
      expect(get(Selectors.nsText)?.textContent).toBe('B')
    })

    it('removes a specific Nanosplash by ID', () => {
      document.body.append(div('a'), div('b'))
      const idA = ns.show('A', '#a') as number
      ns.show('B', '#b')
      expect(getAll(Selectors.ns).length).toBe(2)
      ns.hide(idA)
      expect(getAll(Selectors.ns).length).toBe(1)
      expect(get(Selectors.nsText)?.textContent).toBe('B')
    })

    it('removes all Nanosplash elements when given "*"', () => {
      ns.show('One')
      ns.show('Two')
      ns.hide('*')
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('does nothing when given an unknown ID', () => {
      ns.show('Only one')
      ns.hide(999999)
      expect(getAll(Selectors.ns).length).toBe(1)
    })

    it('does nothing when hiding with an empty queue', () => {
      expect(() => ns.hide()).not.toThrow()
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('leaves no class or style on the host', () => {
      document.body.append(div('container'))
      const id = ns.show('Inside', '#container') as number
      expect(get('#container')?.className).toBe('')
      expect(get('#container')?.hasAttribute('style')).toBe(false)

      ns.hide(id)
      expect(get('#container')?.outerHTML).toBe('<div id="container"></div>')
    })
  })

  describe('style injection', () => {
    it('brings the stylesheet inside the splash and leaves with it', () => {
      const id = ns.show('Loading...') as number
      expect(getAll('style').length).toBe(1)
      expect(get('style')?.parentElement).toBe(get(Selectors.ns))

      ns.hide(id)
      expect(get('style')).toBeNull()
    })

    it('does not touch the page just by creating the API', () => {
      expect(get('style')).toBeNull()
    })

    it('does not duplicate style tags across multiple show calls', () => {
      ns.show('Loading...')
      ns.show('Loading again')

      expect(getAll('style').length).toBe(1)
    })
  })

  describe('timing', () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['setTimeout', 'clearTimeout', 'performance'],
      })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('removes immediately when hidden within the show delay window', () => {
      const tns = useNs({ showDelay: 200, minDuration: 500 })
      const id = tns.show('Fast') as number
      vi.advanceTimersByTime(100)

      tns.hide(id)

      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('hides immediately after the delay window when no minDuration is set', () => {
      const tns = useNs({ showDelay: 100 })
      const id = tns.show('Slowish') as number
      vi.advanceTimersByTime(200)

      tns.hide(id)

      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('defers removal until minDuration has elapsed', () => {
      const tns = useNs({ minDuration: 500 })
      const id = tns.show('Sticky') as number
      vi.advanceTimersByTime(100)

      tns.hide(id)
      expect(getAll(Selectors.ns).length).toBe(1)

      vi.advanceTimersByTime(400)
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('removes immediately when minDuration has already passed', () => {
      const tns = useNs({ minDuration: 100 })
      const id = tns.show('Done') as number
      vi.advanceTimersByTime(200)

      tns.hide(id)

      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('ignores a second hide while removal is pending', () => {
      const tns = useNs({ minDuration: 500 })
      const id = tns.show('Sticky') as number

      tns.hide(id)
      tns.hide(id)
      expect(getAll(Selectors.ns).length).toBe(1)

      vi.advanceTimersByTime(500)
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('FIFO hide skips instances pending removal', () => {
      document.body.append(div('a'), div('b'))
      useNs({ minDuration: 500 }).show('A', '#a')
      ns.show('B', '#b')

      ns.hide() // A (oldest), deferred
      ns.hide() // must target B, not A again

      expect(get('#b ' + Selectors.ns)).toBeNull()
      expect(get('#a ' + Selectors.ns)).toBeTruthy()

      vi.advanceTimersByTime(500)
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('re-show cancels a pending removal and recycles the element', () => {
      const tns = useNs({ minDuration: 500 })
      const id = tns.show('First') as number
      tns.hide(id)

      const recycledId = tns.show('Again')
      vi.advanceTimersByTime(1000)

      expect(getAll(Selectors.ns).length).toBe(1)
      expect(recycledId).toBe(id)
    })

    it('handles the splash being detached externally before deferred removal fires', () => {
      const tns = useNs({ minDuration: 500 })
      const id = tns.show('X') as number
      tns.hide(id)

      get(Selectors.ns)?.remove() // external DOM mutation

      expect(() => vi.advanceTimersByTime(500)).not.toThrow()
      expect(getAll(Selectors.ns).length).toBe(0)
    })
  })

  describe('job pairs', () => {
    it('shows before the job starts and resolves with its result', async () => {
      let resolve!: (value: string) => void
      const promise = new Promise<string>((r) => {
        resolve = r
      })

      const pending = ns.show(['Working…', () => promise])
      expect(getAll(Selectors.ns).length).toBe(1)
      expect(get(Selectors.nsText)?.textContent).toBe('Working…')

      resolve('done')
      await expect(pending).resolves.toBe('done')
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('hides and rethrows when the job rejects', async () => {
      const failing = ns.show([
        'Working…',
        () => Promise.reject(new Error('boom')),
      ])

      await expect(failing).rejects.toThrow('boom')
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('runs an array of pairs sequentially, updating the label per job', async () => {
      const labels: (string | undefined)[] = []
      const currentLabel = () => get(Selectors.nsText)?.textContent ?? undefined

      const results = await ns.show([
        [
          'Step one',
          async () => {
            labels.push(currentLabel())
            return 1
          },
        ],
        [
          'Step two',
          async () => {
            labels.push(currentLabel())
            return 'two'
          },
        ],
        [
          'Step three',
          async () => {
            labels.push(currentLabel())
            return true
          },
        ],
      ])

      expect(results).toEqual([1, 'two', true])
      expect(labels).toEqual(['Step one', 'Step two', 'Step three'])
      expect(getAll(Selectors.ns).length).toBe(0)
      expectTypeOf(results).toEqualTypeOf<[number, string, boolean]>()
    })

    it('reuses a single splash element across the sequence', async () => {
      let firstElement: Element | null = null
      let secondElement: Element | null = null

      await ns.show([
        [
          'A',
          async () => {
            firstElement = get(Selectors.ns)
          },
        ],
        [
          'B',
          async () => {
            secondElement = get(Selectors.ns)
          },
        ],
      ])

      expect(firstElement).toBeTruthy()
      expect(firstElement).toBe(secondElement)
    })

    it('fails fast: later jobs never start after a rejection', async () => {
      const ran: string[] = []

      const failing = ns.show([
        [
          'One',
          async () => {
            ran.push('one')
            return 1
          },
        ],
        [
          'Two',
          async () => {
            ran.push('two')
            throw new Error('boom')
          },
        ],
        [
          'Three',
          async () => {
            ran.push('three')
            return 3
          },
        ],
      ])

      await expect(failing).rejects.toThrow('boom')
      expect(ran).toEqual(['one', 'two'])
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('shows spinner only when a pair has empty text', async () => {
      const seenText: (boolean | null)[] = []
      const textVisible = () => !!get(Selectors.nsText)?.textContent

      await ns.show([
        null,
        async () => {
          seenText.push(textVisible())
        },
      ])
      await ns.show([
        '',
        async () => {
          seenText.push(textVisible())
        },
      ])
      await ns.show([
        undefined,
        async () => {
          seenText.push(textVisible())
        },
      ])

      expect(seenText).toEqual([false, false, false])
    })

    it('drops the text mid-sequence when a later pair has empty text', async () => {
      const states: boolean[] = []
      const textVisible = () => !!get(Selectors.nsText)?.textContent

      await ns.show([
        [
          'Step one',
          async () => {
            states.push(textVisible())
          },
        ],
        [
          null,
          async () => {
            states.push(textVisible())
          },
        ],
      ])

      expect(states).toEqual([true, false])
    })

    it('resolves an empty array without showing a splash', async () => {
      await expect(ns.show([])).resolves.toEqual([])
      expect(getAll(Selectors.ns).length).toBe(0)
    })

    it('still runs jobs when the container cannot be resolved', async () => {
      const result = await ns.show(['X', async () => 42], '#missing')

      expect(result).toBe(42)
      expect(getAll(Selectors.ns).length).toBe(0)
    })
  })

  describe('accessibility', () => {
    it('marks the splash as a polite live status region', () => {
      ns.show('Loading…')
      const element = get(Selectors.ns) as HTMLElement

      expect(element.getAttribute('role')).toBe('status')
      expect(element.getAttribute('aria-live')).toBe('polite')
      expect(element.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
        'true',
      )
    })

    it('toggles aria-busy on the host element', () => {
      const container = div('container')
      document.body.append(container)

      const id = ns.show('Inside', '#container') as number
      expect(container.getAttribute('aria-busy')).toBe('true')

      ns.hide(id)
      expect(container.hasAttribute('aria-busy')).toBe(false)
    })
  })

  describe('spinner', () => {
    it('draws a full ring with an arc on it, inside the element that turns', () => {
      ns.show()
      const [ring, arc, ...rest] = getAll(`${Selectors.nsSpinner} circle`)
      expect(rest).toEqual([])
      // The arc gets its length from the stylesheet, the ring has no gap
      expect(ring?.getAttribute('stroke-dasharray')).toBe('0')
      expect(arc?.hasAttribute('stroke-dasharray')).toBe(false)
      // The ring keeps the stroke of the svg, which --ns-ring-color sets
      expect(ring?.hasAttribute('stroke')).toBe(false)
      expect(arc?.getAttribute('stroke')).toBe('currentColor')
    })
  })

  describe('theming', () => {
    it('exposes public --ns-* theming hooks in the injected stylesheet', () => {
      ns.show('Themed')
      const css = get('.ns style')?.textContent ?? ''

      for (const hook of [
        '--ns-color',
        '--ns-size',
        '--ns-font',
        '--ns-weight',
        '--ns-bg',
        '--ns-z-index',
        '--ns-blur',
        '--ns-shadow-color',
        '--ns-ring-color',
      ]) {
        expect(css).toContain(hook)
      }
    })

    it('respects prefers-reduced-motion in the stylesheet', () => {
      ns.show('Calm')
      const css = get('.ns style')?.textContent ?? ''
      expect(css).toContain('prefers-reduced-motion')
    })

    it('declares no custom properties, so it cannot override page variables', () => {
      ns.show('Loading…')
      const css = get('.ns style')?.textContent ?? ''
      // The host is the page's own element (often `body`), see #62.
      expect(css).not.toMatch(/[{;\s]--[\w-]+\s*:/)
    })
  })

  describe('scroll position', () => {
    it('never reads or writes window.scrollY when showing a body-level splash', () => {
      const scrollYSpy = vi.spyOn(window, 'scrollY', 'get')
      const scrollToSpy = vi.spyOn(window, 'scrollTo')

      ns.show('Loading…')

      expect(scrollYSpy).not.toHaveBeenCalled()
      expect(scrollToSpy).not.toHaveBeenCalled()

      scrollYSpy.mockRestore()
      scrollToSpy.mockRestore()
    })

    it('does not set a --ns-top (or any scroll-derived) property on the host', () => {
      ns.show('Loading…')
      expect(document.body.style.getPropertyValue('--ns-top')).toBe('')
    })

    it('pins the overlay to the viewport for a body-level splash without touching body layout', () => {
      ns.show('Loading…')
      const css = get('.ns style')?.textContent ?? ''

      expect(css).toContain('body>.ns{position:fixed}')
    })
  })

  describe('robustness', () => {
    it('leaves foreign .ns elements alone', () => {
      const rogue = document.createElement('div')
      rogue.className = 'ns'
      rogue.textContent = 'mine'
      document.body.append(rogue)

      const id = ns.show('A')
      expect(id).not.toBeNull()
      expect(() => ns.hide('*')).not.toThrow()
      expect([...getAll(Selectors.ns)]).toEqual([rogue])
      expect(rogue.textContent).toBe('mine')
    })
  })

  describe('version', () => {
    it('exposes the version from package.json', () => {
      expect(typeof ns.version).toBe('string')
      expect(ns.version).toMatch(/^\d+\.\d+\.\d+/)
    })
  })
})
