import css from '@/style/ns.css?inline'
import { version } from '@/../package.json'
import type {
  INanosplash,
  NsLabel,
  NsLabeledJob,
  NsOptions,
  NsShowInput,
} from '@/types/interfaces/INanosplash'
import type { ElementRef } from '@/types/dom.ts'
import type { int } from '@/types/semantic/number.ts'

/** False only in the CDN build, which has no timing options to honor. */
declare const TIMING: boolean

interface Splash extends HTMLElement {
  /** The ID returned by `show()`. */
  i: int
  /** Pending removal: the timer waiting out `minDuration`, or the fade. */
  x?: ReturnType<typeof setTimeout> | Animation | 0
  /** When the splash becomes visible, after `showDelay`. */
  v: number
  /** Until when the splash stays visible, after `minDuration`. */
  u: number
}

// Attribute order is chosen for compression, see ns.css.
const MARKUP =
  '<div role=status aria-live=polite class=ns><style>' +
  css +
  '</style><i><svg aria-hidden=true viewBox="-5.5 -5.5 11 11"><circle r=4 stroke-dasharray=0 /><circle r=4 stroke=currentColor></svg></i><div></div></div>'

let lastId = 0

/** Every splash that is shown or leaving, oldest first. */
let live: Splash[] = []

/** Fade an element in, rising from `from`. Instant under reduced motion. */
const play = (el: Element, from: string | number, delay?: number) =>
  el.animate?.([{ opacity: 0, translate: from }, {}], {
    duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 300,
    delay,
    fill: 'backwards',
  })

const remove = (splash: Splash) => {
  live = live.filter((other) => other !== splash)
  // Other code may have removed it already
  ;((splash.parentNode as Element) || splash).ariaBusy = null
  splash.remove()
}

const leave = (splash?: Splash) => {
  if (!splash || splash.x) return
  const now = TIMING && performance.now()
  const fade = () => {
    if (
      !(splash as Partial<Element>).animate ||
      matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      remove(splash)
    else
      (splash.x = splash.animate({ opacity: 0 }, 300)).onfinish = () =>
        remove(splash)
  }
  if (TIMING && (now as number) < splash.v) remove(splash)
  else if (TIMING && splash.u > (now as number))
    splash.x = setTimeout(fade, splash.u - (now as number))
  else fade()
}

/**
 * Create the Nanosplash API. Creating it does not touch the page.
 *
 * @param options - Anti-flicker timing for every splash shown through it
 */
export const useNs = ({
  showDelay = 0,
  minDuration = 0,
}: NsOptions = {}): INanosplash => {
  const show = (input?: NsShowInput, inside?: ElementRef) => {
    if ((input as [])?.map) return run(input as NsLabeledJob<unknown>, inside)
    const label = (input as NsLabel) || ''
    const host = (inside as Element)?.prepend
      ? (inside as Element)
      : document.querySelector((inside as string) || 'body')
    if (!host) return host

    let splash = live.find((other) => other.parentNode === host)
    if (!splash) {
      host.insertAdjacentHTML('afterbegin', MARKUP)
      splash = host.firstChild as Splash
      host.ariaBusy = true as unknown as string
      splash.i = ++lastId
      live.push(splash)
      play(splash, 0, TIMING ? showDelay : 0)
    }

    // Keep a splash that was about to leave
    if (TIMING) clearTimeout(splash.x as number)
    ;(splash.x as Animation)?.cancel?.()
    splash.x = 0
    if (TIMING)
      splash.u = (splash.v = performance.now() + showDelay) + minDuration

    const slot = splash.lastChild as Element
    if (slot.textContent !== label) {
      slot.textContent = label
      for (const el of splash.children) play(el, '0 .6em')
    }
    return splash.i
  }

  const hide = (id?: int | '*') => {
    if (id === '*') live.map(leave)
    else
      leave(
        live.find((splash) =>
          id ? splash.i === id : !splash.x && splash.isConnected,
        ),
      )
  }

  /** Run one labeled job or a list of them, in order, under one splash. */
  const run = async (
    jobs: NsLabeledJob<unknown> | NsLabeledJob<unknown>[],
    inside?: ElementRef,
  ) => {
    const single = (jobs[1] as (() => void) | undefined)?.call
    const results: unknown[] = []
    let id: int | null | undefined
    try {
      for (const [label, job] of (single
        ? [jobs]
        : jobs) as NsLabeledJob<unknown>[]) {
        id = show(label, inside) as int | null
        results.push(await job())
      }
    } finally {
      if (id) hide(id)
    }
    return single ? results[0] : results
  }

  return { show: show as INanosplash['show'], hide, version }
}
