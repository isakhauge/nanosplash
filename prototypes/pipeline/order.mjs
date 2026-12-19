// PROTOTYPE. node prototypes/pipeline/order.mjs <folder with terser and @swc/core>
// Searches for the order of declarations, rules and attributes that compresses best.
import fs from 'node:fs'
import path from 'node:path'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import zlib from 'node:zlib'
const gz = (s) => zlib.gzipSync(s, { level: 9 }).length
// Split at top level only
const split = (s, ch) => { const r = []; let d = 0, t = ''; for (const c of s) { if ('({'.includes(c)) d++; if (')}'.includes(c)) d--; if (c === ch && !d) { r.push(t); t = '' } else t += c } r.push(t); return r }
const rules = (css) => { const r = []; let d = 0, t = ''; for (const c of css) { t += c; if (c === '{') d++; if (c === '}' && !--d) { r.push(t); t = '' } } return r }
export const parse = (css) => rules(css).map((r) => { if (r[0] === '@') return { fixed: r, last: r.startsWith('@media') }; const i = r.indexOf('{'); return { sel: r.slice(0, i), decl: split(r.slice(i + 1, -1), ';') } })
export const print = (rs) => rs.map((r) => r.fixed ?? `${r.sel}{${r.decl.join(';')}}`).join('')
const print2 = (a) => `<div ${a.div.join(' ')}>`, print3 = (a) => `<svg ${a.svg.join(' ')}>`
if (!isMainThread) {
  const { codes, css, seed: s0, budget } = workerData; let seed = s0
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n
  const attrs = { div: ['class=ns', 'role=status', 'aria-live=polite'], svg: ['viewBox="-4 -4 8 8"', 'aria-hidden=true'] }
  const D0 = print2(attrs), S0 = print3(attrs)
  const parts = codes.map((c) => { if (c.split(css).length !== 2 || c.split(D0).length !== 2 || c.split(S0).length !== 2) throw Error('text not found once'); return c })
  const render = (st) => parts.map((c) => c.replace(css, () => print(st.r)).replace(D0, () => print2(st.a)).replace(S0, () => print3(st.a)))
  const size = (st) => render(st).map(gz)
  const score = (s) => s[1] * 3 + s[0] + s[2] // CJS is the tightest
  const clone = (st) => ({ r: st.r.map((r) => (r.decl ? { ...r, decl: [...r.decl] } : r)), a: { div: [...st.a.div], svg: [...st.a.svg] } })
  const move = (x) => { const [e] = x.splice(rnd(x.length), 1); x.splice(rnd(x.length + 1), 0, e) }
  let cur = { r: parse(css), a: attrs }, cs = score(size(cur)), best = cur, bs = cs
  for (let i = 0; i < budget; i++) {
    const n = clone(cur), k = rnd(10)
    if (k < 7) { const c = n.r.filter((r) => r.decl?.length > 1); move(c[rnd(c.length)].decl) } else if (k < 9) { const m = n.r.filter((r) => r.last), o = n.r.filter((r) => !r.last); move(o); n.r = [...o, ...m] } else move(n.a[rnd(3) ? 'div' : 'svg'])
    const s = score(size(n)), T = 6 * (1 - i / budget)
    if (s <= cs || rnd(1e6) / 1e6 < Math.exp((cs - s) / (T + 0.01))) { cur = n; cs = s; if (s < bs) { best = n; bs = s } }
  }
  parentPort.postMessage({ score: bs, size: size(best), codes: render(best), css: print(best.r), attrs: best.a })
} else {
  const { bundle, out } = await import('./lib.mjs'), { js, readable, strip } = await import('./final.mjs')
  const { gzip, BUDGET, FORMATS } = await import('../../scripts/size/lib.mjs')
  const rows = {}, show = (s) => ({ ESM: s[0], CJS: s[1], IIFE: s[2], 'ESM room': BUDGET[0] - s[0], 'CJS room': BUDGET[1] - s[1], 'IIFE room': BUDGET[2] - s[2] })
  for (const still of [false, true]) {
    const css = strip(readable(still)), name = still ? 'static arc when reduced' : 'slow arc when reduced'
    const all = {}
    for (const m of ['oxc', 'terser', 'swc']) { all[m] = []; for (const f of FORMATS) all[m].push(await bundle({ js, css }, f, m)); rows[`${name}, ${m}`] = show(all[m].map(gzip)) }
    FORMATS.forEach((f, i) => fs.writeFileSync(path.join(out, `${still ? 'static' : 'slow'}.${f}.js`), all.oxc[i]))
    const res = await Promise.all([1, 2, 3, 4, 5, 6].map((seed) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { codes: all.oxc, css, seed: seed * 7919, budget: 40000 } }).on('message', ok).on('error', no))))
    res.sort((a, b) => a.score - b.score)
    rows[`${name}, oxc, best order`] = show(res[0].size); rows[`${name}, oxc, worst of 6 searches`] = show(res[5].size)
    FORMATS.forEach((f, i) => fs.writeFileSync(path.join(out, `${still ? 'static' : 'slow'}Ordered.${f}.js`), res[0].codes[i]))
    fs.writeFileSync(path.join(out, `${still ? 'static' : 'slow'}Ordered.json`), JSON.stringify({ css: res[0].css, attrs: res[0].attrs }, null, 1))
  }
  console.table(rows)
}
