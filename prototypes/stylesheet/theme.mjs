// PROTOTYPE. node prototypes/stylesheet/theme.mjs  (after build.mjs)
// Compares computed styles and positions with the stand-in, for every theme setting, in headless Chrome.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
const out = path.join(import.meta.dirname, 'out')
const read = (n) => fs.readFileSync(path.join(out, n + '.iife.js'), 'utf8')
// FILES: comma-separated bundles, the first is the reference
const list = process.env.FILES?.split(',')
const names = list?.map((f) => path.basename(f)) ?? ['stand-in-from-72', 'final-same-look', 'final-one-cap']
const codes = list?.map((f) => fs.readFileSync(f, 'utf8')) ?? names.map(read)
async function client() {
  const codes = await (await fetch('/codes')).json(), res = []
  const PROPS = ['color', 'background-color', 'backdrop-filter', 'text-shadow', 'box-shadow', 'font-size', 'font-family', 'font-weight', 'z-index', 'border-radius', 'animation-duration', 'animation-name', 'display', 'position', 'overflow', 'text-overflow', 'white-space', 'filter', 'stroke-dasharray', 'stroke-linecap', 'stroke', 'fill', 'gap', 'max-width', 'color-scheme']
  const page = { none: '', root: ':root{--ns-color:rgb(1,2,3);--ns-size:31px;--ns-bg:rgb(4,5,6);--ns-blur:blur(2px);--ns-shadow-color:red;--ns-z-index:7;--ns-weight:700;--ns-font:Courier}', container: '#a{--ns-color:rgb(9,8,7);--ns-size:12px;--ns-bg:tan}' }
  for (const code of codes) {
    const v = {}
    for (const [pn, pcss] of Object.entries(page)) for (const theme of ['', 'light', 'dark']) for (const width of [320, 1300]) {
      const f = document.createElement('iframe'); f.width = width; f.height = 300
      f.srcdoc = `<!doctype html><html ${theme && 'data-theme=' + theme}><style>${pcss}</style><body><div id=a style="width:90%;height:60px;border-radius:9px"><i>x</i></div><div id=b style="width:150px;height:60px"></div>`
      await new Promise((r) => { f.onload = r; document.body.append(f) })
      const w = f.contentWindow, d = w.document; w.eval(code); w.dispatchEvent(new w.Event('load'))
      const long = 'a very long label that cannot fit '.repeat(9)
      for (const [label, name] of [['Hi', 'short'], [long, 'long'], ['', 'empty']]) {
        w.ns.show(label, '#a'); w.ns.show(label, '#b'); w.ns.show(label); await new Promise((r) => setTimeout(r, 0))
        for (const [h, e] of [['a', d.querySelector('#a')], ['b', d.querySelector('#b')], ['body', d.body]]) {
          const s = e.querySelector(':scope>.ns')
          for (const [k, n] of [['ns', s], ['spin', s.children[1]], ['text', s.children[2]]]) {
            const key = [pn, theme || 'auto', width, name, h, k].join('|'), c = w.getComputedStyle(n)
            for (const p of PROPS) v[key + '|' + p] = c.getPropertyValue(p)
            const r = n.getBoundingClientRect(); v[key + '|rect'] = [r.x, r.y, r.width, r.height].map((x) => x.toFixed(1)).join()
          }
        }
      }
      f.remove()
    }
    res.push(v)
  }
  await fetch('/done', { method: 'POST', body: JSON.stringify({ dark: matchMedia('(prefers-color-scheme:dark)').matches, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches, res }) })
}
const run = (flags) => new Promise((done) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ns-theme-')); let chrome
  const server = http.createServer((q, s) => {
    if (q.url === '/codes') return s.end(JSON.stringify(codes))
    if (q.url !== '/done') return s.setHeader('content-type', 'text/html').end(`<!doctype html><body><script>(${client})()</script>`)
    let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
      s.end(); server.close(); const { dark, reduced, res } = JSON.parse(b), lines = [`OS dark ${dark}, reduced ${reduced}: ${Object.keys(res[0]).length} values`]
      for (let i = 1; i < res.length; i++) {
        const d = Object.keys(res[0]).filter((k) => res[0][k] !== res[i][k]); lines.push(`  ${names[i]}: ${d.length} differ`)
        const groups = {}; for (const k of d) { const a = k.split('|'); (groups[a.slice(4).join(' ') + ' @' + a[2]] ??= []).push(`${a.slice(0, 4).join('|')} ${res[0][k]} -> ${res[i][k]}`) }
        for (const [g, x] of Object.entries(groups)) lines.push(`    ${g} (${x.length}) e.g. ${x[0]}`)
      }
      chrome.on('exit', () => { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); done(lines.join('\n')) }); chrome.kill()
    })
  }).listen(0, '127.0.0.1', () => { chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-first-run', `--user-data-dir=${profile}`, ...flags, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' }) })
})
for (const t of await Promise.all([run(['--blink-settings=preferredColorScheme=1']), run(['--blink-settings=preferredColorScheme=0']), run(['--blink-settings=preferredColorScheme=1', '--force-prefers-reduced-motion'])])) console.log(t)
