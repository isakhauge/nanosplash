// PROTOTYPE. Documented styling and accessibility, in three engines, with real media settings.
// PW=<folder with playwright> node prototypes/combined.mjs <ns.iife.js> <ns.cjs.js> [published ns.iife.js, for pictures]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const pw = createRequire(path.resolve(process.env.PW) + '/x.js')('playwright')
const [iife, cjs, old] = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8'))
const html = '<!doctype html><style>body{margin:0;font:14px system-ui}#a,#b{height:150px;width:320px;border-radius:16px;background:#9ab}#b{--ns-color:rgb(1, 2, 3);--ns-size:30px;--ns-weight:700;--ns-font:Georgia;--ns-bg:rgb(9, 9, 9);--ns-z-index:7;--ns-blur:blur(2px);--ns-shadow-color:rgb(4, 5, 6)}</style><div id=a><button>x</button> Some text behind the splash</div><div id=b></div>'
const want = (r) => Object.entries(r).filter(([, v]) => v !== true).map(([k, v]) => `${k}: ${v}`)
async function run(name) {
  const browser = await pw[name].launch({ executablePath: process.env.EXE }), bad = [], errors = []
  const open = async (opts, code = iife) => { const p = await browser.newPage({ viewport: { width: 700, height: 330 }, deviceScaleFactor: 2, ...opts }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await p.setContent(html); await p.evaluate((c) => { window.exports = {}; (0, eval)(c); dispatchEvent(new Event('load')) }, code); return p }
  const check = (title, r) => bad.push(...want(r).map((w) => `${title}: ${w}`))
  let p = await open({ colorScheme: 'light' })
  check('theme', await p.evaluate(async () => {
    ns.show('A', '#a'); ns.show('B', '#b'); await new Promise((r) => setTimeout(r, 500))
    const s = (q) => getComputedStyle(document.querySelector(q)), is = (a, b) => a === b || `${a}, wanted ${b}`, a = s('#a>.ns'), b = s('#b>.ns'), blur = (x) => x.backdropFilter ?? x.webkitBackdropFilter
    return { color: is(a.color, 'rgb(47, 79, 79)'), size: is(a.fontSize, '20px'), weight: is(a.fontWeight, '400'), font: is(a.fontFamily.replace(/"/g, ''), 'Inter, Helvetica, Arial, sans-serif'), bg: is(a.backgroundColor, 'rgba(255, 255, 255, 0.9)'), z: is(a.zIndex === '9999999999' || +a.zIndex > 2e9, true), blur: is(blur(a), 'blur(5px)'), radius: is(a.borderRadius, '16px'),
      ownColor: is(b.color, 'rgb(1, 2, 3)'), ownSize: is(b.fontSize, '30px'), ownWeight: is(b.fontWeight, '700'), ownFont: is(/^"?Georgia/.test(b.fontFamily), true), ownBg: is(b.backgroundColor, 'rgb(9, 9, 9)'), ownZ: is(b.zIndex, '7'), ownBlur: is(blur(b), 'blur(2px)'), ownShadow: is(b.textShadow.includes('rgb(4, 5, 6)'), true), spinner: is(s('#b svg').width, '27px'), stroke: is(s('#b svg').stroke, 'rgb(1, 2, 3)'),
      role: is(document.querySelector('#a>.ns').getAttribute('role'), 'status'), live: is(document.querySelector('#a>.ns').getAttribute('aria-live'), 'polite'), hidden: is(document.querySelector('#a svg').getAttribute('aria-hidden'), 'true'), busy: is(document.querySelector('#a').getAttribute('aria-busy'), 'true'), covers: is(!!document.elementFromPoint(20, 10).closest('.ns'), true), otherStyle: is(getComputedStyle(document.querySelector('button')).color !== a.color, true) }
  }))
  await p.screenshot({ path: path.join(process.env.SHOTS, `${name}-light.png`) })
  check('data-theme', await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; const c = getComputedStyle(document.querySelector('#a>.ns')); return { color: c.color === 'rgb(250, 250, 250)' || c.color, bg: c.backgroundColor.startsWith('rgba(9, 9, 11, 0.8') || c.backgroundColor } }))
  p = await open({ colorScheme: 'dark' })
  check('dark', await p.evaluate(() => { ns.show('A', '#a'); const c = () => getComputedStyle(document.querySelector('#a>.ns')).color, d = c(); document.documentElement.dataset.theme = 'light'; return { color: d === 'rgb(250, 250, 250)' || d, forcedLight: c() === 'rgb(47, 79, 79)' || c() } }))
  p = await open({ reducedMotion: 'reduce' }, cjs)
  check('reduced motion', await p.evaluate(async () => {
    const n = exports.useNs({ showDelay: 200 }), o = () => +getComputedStyle(document.querySelector('.ns')).opacity, wait = (t) => new Promise((r) => setTimeout(r, t)), id = n.show('A'), r = {}
    await wait(60); r.delay = o() === 0 || o(); await wait(250); r.shown = o() === 1 || o(); n.show('B'); await wait(30); r.label = getComputedStyle(document.querySelector('.ns div')).opacity === '1'; r.slow = getComputedStyle(document.querySelector('.ns svg')).animationDuration === '12s'; n.hide(id); r.instant = !document.querySelector('.ns'); return r
  }))
  if (old) { p = await open({ colorScheme: 'light' }, old); await p.evaluate(() => { ns.show('A', '#a'); ns.show('B', '#b') }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(process.env.SHOTS, `${name}-old.png`) }) }
  console.log(name, browser.version(), bad.length || errors.length ? [...bad, ...errors] : 'all documented styling and accessibility ok'); await browser.close()
}
for (const n of process.env.ENGINES?.split(',') ?? ['chromium', 'firefox', 'webkit']) await run(n).catch((e) => console.log(n, 'could not run:', e.message.split('\n')[0]))
