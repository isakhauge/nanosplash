// PROTOTYPE. node prototypes/pipeline/golf.mjs <folder with terser and @swc/core>
import { gzip, BUDGET, FORMATS } from '../../scripts/size/lib.mjs'
import { base, bundle } from './lib.mjs'
import { transform } from 'lightningcss'
const rep = (s, pairs) => pairs.reduce((s, [a, b]) => { if (!s.includes(a)) throw Error('missing ' + a); return s.replaceAll(a, () => b) }, s)
const J = (...p) => (v) => ({ ...v, js: rep(v.js, p) }), C = (...p) => (v) => ({ ...v, css: rep(v.css, p) })
const both = (f, g) => (v) => g(f(v))
const ver = (a, b, c) => (a << 16) | (b << 8) | (c || 0)
export const steps = {
  'svg by tag': both(J(['<svg class=nss ', '<svg ']), C(['.nss', '.ns svg'])),
  'label by tag': both(J(['<div class=nst>', '<div>']), C(['.nst', '.ns div'])),
  'array test': J(["Array.isArray(text)", 'text?.map'], ["typeof jobs[1] === 'function'", 'jobs[1]?.call']),
  'resolve host': J(['inside ? inside.prepend ? inside : document.querySelector(inside) : document.body', "inside?.prepend ? inside : document.querySelector(inside || 'body')"]),
  'shared reduced test': J(["const play =", "const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches\nconst play ="], ["duration: matchMedia('(prefers-reduced-motion:reduce)').matches ?", 'duration: still() ?'], ["!s.animate || matchMedia('(prefers-reduced-motion:reduce)').matches", '!s.animate || still()']),
  'keyframe name ns': C(['nsd', 'ns']),
  'drop without host variable': J(["const host = s.parentNode\n  live", 'live'], ["  s.remove()\n  if (host) host.ariaBusy = null", "  if (s.parentNode) s.parentNode.ariaBusy = null\n  s.remove()"]),
  'else for rescue': J(["    clearTimeout(s.x)", "    clearTimeout(s.x)"]),
  'one clock variable': J(["  const now = performance.now()\n", ''], ['now < s.v', 'performance.now() < s.v'], ['TIMING && s.u > now', 'TIMING && s.u > performance.now()'], ['s.u - now', 's.u - performance.now()']),
  'darkslategray as hex': C(['DarkSlateGray', '#2f4f4f']),
  'flex shorthand grid': C(['display:flex;place-content:center;place-items:center', 'display:flex;align-items:center;justify-content:center']),
}
delete steps['else for rescue']
const row = async (v, min) => { const s = []; for (const f of FORMATS) s.push(gzip(await bundle(v, f, min))); return s }
const show = (s) => ({ ESM: s[0], CJS: s[1], IIFE: s[2], 'CJS room': BUDGET[1] - s[1], 'IIFE room': BUDGET[2] - s[2] })
if (process.argv[1].endsWith('golf.mjs')) {
  const rows = {}; const first = await row(base)
  rows.start = show(first)
  for (const [n, f] of Object.entries(steps)) { try { rows[n] = show(await row(f(base))) } catch (e) { rows[n] = { ESM: e.message } } }
  // greedy: keep each step that helps
  let v = base, best = first; const kept = []
  for (let again = true; again;) { again = false
    let pick; for (const [n, f] of Object.entries(steps)) { if (kept.includes(n)) continue; let w; try { w = f(v) } catch { continue } const s = await row(w); if (s[1] < (pick?.s[1] ?? best[1])) pick = { n, w, s } }
    if (pick) { v = pick.w; best = pick.s; kept.push(pick.n); again = true } }
  rows['best combination'] = show(best)
  for (const m of ['oxc', 'swc']) rows['best combination, ' + m] = show(await row(v, m))
  const lc = transform({ filename: 'a.css', code: Buffer.from(v.css), minify: true, targets: { chrome: ver(125), firefox: ver(127), safari: ver(17, 5), ios_saf: ver(17, 5) } }).code.toString()
  for (const m of ['terser', 'oxc', 'swc']) rows['best, Lightning CSS, ' + m] = show(await row({ ...v, css: lc }, m))
  console.table(rows); console.log('kept:', kept.join(', ')); console.log(lc)
}
