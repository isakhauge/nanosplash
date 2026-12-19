// Behaviour checks for one bundle in jsdom:
//   node scripts/size/smoke.mjs <file> <es|cjs|iife>
// Prints a JSON object: check name -> 'ok' or the error. Every check is named
// after what it proves, so a failing check says what a variant has lost.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { JSDOM, VirtualConsole } from 'jsdom'

const [, , file, format] = process.argv
const code = fs.readFileSync(file, 'utf8')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** A page with the bundle loaded. `mode` selects what the browser supports. */
async function page(mode = 'full') {
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', (e) => errors.push(e.message))
  const { window } = new JSDOM(
    '<!doctype html><body><p id=p>x</p><div id=a><i></i></div><div id=b></div>',
    { runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole },
  )
  const calls = []
  if (mode !== 'noAnimate') {
    window.Element.prototype.animate = function (frames, options) {
      let cancel
      const finished = new Promise((resolve, reject) => {
        cancel = () => reject(Error('AbortError'))
        setTimeout(resolve, 5)
      })
      calls.push({ el: this, frames, options })
      return { finished, cancel }
    }
  }
  if (mode !== 'noMatchMedia')
    window.matchMedia = () => ({ matches: mode === 'reduced' })
  else window.matchMedia = undefined

  let useNs
  let beforeLoad
  if (format === 'iife') {
    window.eval(code)
    beforeLoad = window.ns?.show
    // jsdom fires the load event by itself
    if (window.document.readyState !== 'complete')
      await new Promise((r) => window.addEventListener('load', r))
    assert.ok(window.ns?.show, 'window.ns is missing')
  } else {
    const body = code.replace(
      /export\s*\{\s*([\w$]+)(?:\s+as\s+useNs)?\s*\};?\s*$/,
      'exports.useNs = $1',
    )
    const exports = window.eval(
      `(function () { const exports = {}; ${body}\n;return exports })()`,
    )
    useNs = exports.useNs
  }
  const doc = window.document
  return {
    window,
    doc,
    calls,
    errors,
    useNs,
    beforeLoad,
    api: useNs ? useNs() : window.ns,
    splashes: () => [...doc.querySelectorAll('.ns')],
    overlays: () => calls.filter((c) => c.options.pseudoElement).length,
    css: () => doc.querySelector('style#ns').textContent,
  }
}

const text = (el) => el?.textContent.trim()
const tests = {}
const test = (name, mode, run) => (tests[name] = { mode, run })

// Core: every variant must pass these
test('core: show, label and id', 'full', ({ api, splashes }) => {
  assert.equal(typeof api.show('One'), 'number')
  assert.equal(splashes().length, 1)
  assert.equal(text(splashes()[0]), 'One')
})
test('core: no label', 'full', ({ api, splashes }) => {
  api.show()
  assert.equal(text(splashes()[0]), '')
})
test('core: unresolved container', 'full', ({ api, splashes }) => {
  assert.equal(api.show('x', '#none'), null)
  assert.equal(splashes().length, 0)
})
test('core: container by selector and element', 'full', ({ api, doc }) => {
  const a = api.show('A', '#a')
  const b = api.show('B', doc.querySelector('#b'))
  assert.notEqual(a, b)
  assert.equal(text(doc.querySelector('#a > .ns')), 'A')
  assert.equal(text(doc.querySelector('#b > .ns')), 'B')
})
test('core: one splash with the latest label', 'full', async (p) => {
  for (const label of ['A', 'B', 'C']) p.api.show(label)
  await sleep(60)
  assert.equal(p.splashes().length, 1)
  assert.equal(text(p.splashes()[0]), 'C')
})
test('core: hide by id cleans the host', 'full', async (p) => {
  const id = p.api.show('A', '#a')
  p.api.show('B', '#b')
  p.api.hide(id)
  await sleep(40)
  const host = p.doc.querySelector('#a')
  // 4.2.2 leaves empty `class` and `style` attributes behind
  assert.equal(host.className + (host.getAttribute('style') ?? ''), '')
  assert.equal(host.hasAttribute('aria-busy'), false)
  assert.equal(p.splashes().length, 1)
})
test('core: show during a hide keeps a splash', 'full', async (p) => {
  p.api.hide(p.api.show('A'))
  p.api.show('B')
  await sleep(60)
  assert.equal(text(p.splashes()[0]), 'B')
})
test('core: hide during a label change', 'full', async (p) => {
  p.api.show('A')
  p.api.hide(p.api.show('B'))
  await sleep(60)
  assert.equal(p.splashes().length, 0)
})
test('core: one valid style tag, added on show', 'full', (p) => {
  assert.equal(p.doc.querySelector('style'), null)
  p.api.show('A', '#a')
  p.api.show('B', '#b')
  assert.equal(p.doc.querySelectorAll('style#ns').length, 1)
  assert.ok(p.doc.querySelector('style').sheet.cssRules.length > 5)
  assert.ok(!p.css().includes('//#'))
})

// One or more checks per removable feature
test('jobs', 'full', async ({ api, splashes }) => {
  const seen = []
  const job = (value) => async () => {
    seen.push(splashes().length)
    return value
  }
  const result = await api.show([
    ['A', job(1)],
    ['B', job(2)],
  ])
  assert.deepEqual([...result], [1, 2])
  assert.equal(await api.show(['C', job(3)]), 3)
  assert.deepEqual(seen, [1, 1, 1])
  assert.equal((await api.show([])).length, 0)
  assert.equal(await api.show(['D', async () => 4], '#none'), 4)
  let late = false
  const failing = api.show([
    ['bad', () => Promise.reject(Error('boom'))],
    ['late', async () => (late = true)],
  ])
  await assert.rejects(failing, /boom/)
  assert.equal(late, false)
  await sleep(60)
  assert.equal(splashes().length, 0)
})
test('shuffle', 'full', async ({ api, calls }) => {
  api.show('A')
  api.show('B')
  await sleep(40)
  assert.equal(calls.length, 4)
})
test('exit', 'full', async ({ api, splashes, overlays }) => {
  api.hide(api.show('A'))
  assert.equal(splashes().length, 1)
  assert.equal(overlays(), 1)
})
test('enter', 'full', ({ api, css }) => {
  api.show()
  assert.match(css(), /nsAscend/)
})
test('showDelay', 'full', async ({ useNs, splashes, doc }) => {
  if (!useNs) return
  const api = useNs({ showDelay: 1000 })
  const id = api.show('A')
  assert.equal(doc.body.style.getPropertyValue('--ns-show-delay'), '1000ms')
  api.hide(id)
  assert.equal(splashes().length, 0)
})
test('minDuration', 'full', async ({ useNs, splashes }) => {
  if (!useNs) return
  const api = useNs({ minDuration: 200 })
  api.hide(api.show('A'))
  await sleep(50)
  assert.equal(splashes().length, 1)
  await sleep(250)
  assert.equal(splashes().length, 0)
})
test('cancelDeferred', 'full', async ({ useNs, splashes }) => {
  if (!useNs) return
  const api = useNs({ minDuration: 40 })
  const id = api.show('A')
  api.hide(id)
  assert.equal(api.show('A'), id)
  await sleep(100)
  assert.equal(splashes().length, 1)
})
test('hideOldest', 'full', async ({ api, splashes }) => {
  api.show('A', '#a')
  api.show('B', '#b')
  api.hide()
  api.hide()
  await sleep(40)
  assert.equal(splashes().length, 0)
})
test('fifoSort', 'full', async ({ api, splashes }) => {
  api.show('nested', '#a')
  api.show('body')
  api.hide()
  await sleep(40)
  assert.equal(text(splashes()[0]), 'body')
})
test('hideAll', 'full', async ({ api, splashes }) => {
  api.show('A', '#a')
  api.show('B')
  api.hide('*')
  await sleep(40)
  assert.equal(splashes().length, 0)
})
test('recycle', 'full', ({ api, splashes }) => {
  const id = api.show('A')
  const [el] = splashes()
  assert.equal(api.show('B'), id)
  assert.equal(splashes()[0], el)
})
test('animateFallback', 'noAnimate', async ({ api, splashes }) => {
  const id = api.show('A')
  api.show('B')
  await sleep(0)
  assert.equal(text(splashes()[0]), 'B')
  api.hide(id)
  await sleep(0)
  assert.equal(splashes().length, 0)
})
test('reducedJs', 'reduced', ({ api, splashes, calls }) => {
  api.show('A')
  const id = api.show('B')
  assert.equal(text(splashes()[0]), 'B')
  api.hide(id)
  assert.equal(splashes().length, 0)
  assert.equal(calls.length, 0)
})
test('matchMediaFallback', 'noMatchMedia', async ({ api, splashes }) => {
  api.show('A')
  const id = api.show('B')
  await sleep(40)
  assert.equal(text(splashes()[0]), 'B')
  api.hide(id)
  await sleep(40)
  assert.equal(splashes().length, 0)
})
for (const [name, pattern] of Object.entries({
  reducedCss: /prefers-reduced-motion/,
  darkOS: /prefers-color-scheme/,
  darkAttr: /data-theme/,
  shadow: /--ns-shadow-color:/,
  blur: /--ns-blur:/,
  truncate: /ellipsis/,
  bodyLabelWidth: /40rem/,
  emptySlot: /:empty/,
  radius: /border-radius:inherit/,
  arc: /nsDash/,
  showDelayDefault: /--ns-show-delay:0/,
})) {
  test(name, 'full', ({ api, css }) => {
    api.show()
    assert.match(css(), pattern)
  })
}
test('a11y', 'full', ({ api, splashes, doc }) => {
  api.show('A')
  assert.equal(splashes()[0].getAttribute('role'), 'status')
  assert.equal(splashes()[0].getAttribute('aria-live'), 'polite')
  assert.equal(doc.body.getAttribute('aria-busy'), 'true')
  const svg = doc.querySelector('svg')
  if (svg) assert.equal(svg.getAttribute('aria-hidden'), 'true')
})
test('version', 'full', ({ api }) => assert.equal(api.version, '4.2.2'))
test('staleStyle', 'full', ({ api, doc, css }) => {
  api.show('A')
  doc.querySelector('style#ns').textContent = 'old'
  api.show('B')
  assert.notEqual(css(), 'old')
})
test('emptyHide', 'full', ({ api }) => {
  api.hide(999)
  api.hide()
})
test('pendingGuard', 'full', async ({ api, overlays }) => {
  const id = api.show('A')
  api.hide(id)
  api.hide(id)
  assert.equal(overlays(), 1)
})
test('midShuffle', 'full', async ({ api, calls }) => {
  api.show('A')
  api.hide(api.show('B'))
  await sleep(40)
  assert.equal(calls.length, 5) // label exit 2, hide 3, no label enter
})
test('firstChild', 'full', ({ api, doc, splashes }) => {
  api.show('A')
  assert.equal(doc.body.firstElementChild, splashes()[0])
})
test('loadEvent', 'full', ({ beforeLoad }) => {
  if (format === 'iife') assert.equal(beforeLoad, undefined)
})
test('detached, hide deferred', 'full', async ({ useNs, splashes, errors }) => {
  if (!useNs) return
  const api = useNs({ minDuration: 30 })
  api.hide(api.show('A'))
  splashes()[0].remove()
  await sleep(60)
  assert.deepEqual(errors, [])
})
test('detached, hide animating', 'full', async ({ api, splashes }) => {
  api.hide(api.show('A'))
  splashes()[0].remove()
  await sleep(40)
})
const rogue = ({ doc }) => {
  const el = doc.createElement('div')
  el.className = 'ns'
  doc.body.append(el)
}
test('foreign, hide all', 'full', async (p) => {
  rogue(p)
  p.api.hide('*')
  await sleep(40)
  assert.equal(p.splashes().length, 0)
})
test('foreign, hide all, no animate', 'noAnimate', (p) => {
  rogue(p)
  p.api.hide('*')
  assert.equal(p.splashes().length, 0)
})
test('foreign, show over it', 'full', (p) => {
  rogue(p)
  p.api.show('A')
  assert.equal(text(p.splashes()[0]), 'A')
})

let rejection
process.on('unhandledRejection', (e) => (rejection ??= e))

const results = {}
if (format === 'es') {
  // The module must also load where there is no page, as in server rendering
  const { useNs } = await import(
    'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
  )
  assert.equal(typeof useNs, 'function')
}
for (const [name, { mode, run }] of Object.entries(tests)) {
  rejection = undefined
  const p = await page(mode)
  try {
    await run(p)
    await sleep(0)
    if (rejection) throw rejection
    results[name] = 'ok'
  } catch (e) {
    results[name] = String(e.message).split('\n')[0] || 'failed'
  }
  // Let animations that are still running settle before the next check
  await sleep(15)
  p.window.close()
}
process.stdout.write(JSON.stringify(results))
