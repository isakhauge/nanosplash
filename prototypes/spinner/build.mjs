// PROTOTYPE. node prototypes/spinner/build.mjs <folder with terser> <published 4.2.2 ns.iife.js>
// Prints sizes and writes the comparison page to prototypes/spinner/out/index.html
import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { gzip, BUDGET, FORMATS } from '../../scripts/size/lib.mjs'
import { models } from '../state-model/gen.mjs'
import { designs, sheet } from './designs.mjs'
const terser = createRequire(path.resolve(process.argv[2]) + '/x.js')('terser')
const out = path.join(import.meta.dirname, 'out'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out)
async function bundle(d, format) {
  const src = path.join(out, `entry-${format}.js`)
  fs.writeFileSync(src, format === 'iife' ? `import {useNs} from 'virtual:model';addEventListener('load',()=>{window.ns=useNs()})` : `export {useNs} from 'virtual:model'`)
  const model = models.list.replace('<div class=nss></div>', () => d.html)
  const ids = { 'virtual:model': model, 'virtual:css': 'export default ' + JSON.stringify(sheet(d)), 'virtual:version': 'export const version="4.2.2"' }
  const r = await build({ configFile: false, logLevel: 'error', mode: 'production',
    define: { HOST_CLASS: 'false', PSEUDO: 'false', INLINE_STYLE: 'true', HOLD_DELAY: 'false', TIMING: String(format !== 'iife') },
    plugins: [{ name: 'v', resolveId: (id) => (id in ids ? '\0' + id : null), load: (id) => ids[id.slice(1)] }],
    build: { write: false, minify: false, target: ['chrome125', 'firefox127', 'safari17.5'], lib: { entry: src, name: 'ns', formats: [format], fileName: () => 'x.js' }, rolldownOptions: { output: { generatedCode: { symbols: false } } } } })
  return (await terser.minify([r].flat()[0].output[0].code, { module: format === 'es', toplevel: true, ecma: 2020, compress: { passes: 3, inline: 1, ecma: 2020 } })).code
}
const rows = {}, cards = [{ title: 'Nanosplash 4.2.2', note: 'Today, for comparison.', meta: 'CJS 2,696 B', code: fs.readFileSync(process.argv[3], 'utf8') }]
for (const [k, d] of Object.entries(designs)) {
  const s = []; let code
  for (const f of FORMATS) { code = await bundle(d, f); fs.writeFileSync(path.join(out, `${k}.${f}.js`), code); s.push(gzip(code)) }
  rows[d.title] = { ESM: s[0], CJS: s[1], IIFE: s[2], 'CJS room': BUDGET[1] - s[1], 'IIFE room': BUDGET[2] - s[2] }
  const room = BUDGET[1] - s[1]
  cards.push({ title: d.title, note: d.note, meta: `CJS ${s[1].toLocaleString('en')} B, ` + (room < 0 ? `${-room} B over budget` : `${room} B to spare`), over: room < 0, code })
}
console.table(rows)
const page = `<!doctype html><meta charset=utf-8><title>Nanosplash spinner prototypes</title>
<style>
:root{color-scheme:light}body{font:15px/1.5 system-ui,sans-serif;margin:0;padding:24px;background:#f4f4f5;color:#18181b;max-width:1240px;margin-inline:auto}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;max-width:70ch}form{display:flex;flex-wrap:wrap;gap:8px 20px;position:sticky;top:0;background:#f4f4f5;padding:12px 0;z-index:1}
label{display:flex;gap:6px;align-items:center}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,540px),1fr));gap:16px}
section{background:#fff;border:1px solid #d4d4d8;border-radius:10px;padding:14px}h2{font-size:16px;margin:0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}h2 span{font-weight:400;font-size:13px;color:#52525b;font-variant-numeric:tabular-nums}h2 .over{color:#b91c1c}
section p{margin:0 0 8px;font-size:13px;color:#52525b}iframe{width:100%;height:190px;border:0;border-radius:6px;display:block}
</style>
<h1>Prototype: which spinner should Nanosplash use?</h1>
<p>Every box runs the real prototype bundle. Sizes are gzipped; the CJS budget is 1,348 B, and whatever is left is also needed for motion. The boxes show a 14 px, 20 px (default) and 48 px splash, and one without a label.</p>
<form><label><input type=checkbox name=dark> Dark</label><label><input type=checkbox name=reduced> Reduced motion</label><label>Color <select name=color><option value="">Default<option>tomato<option>royalblue</select></label><button type=button id=relabel>Change label</button></form>
<main></main>
<script>
const cards=${JSON.stringify(cards).replaceAll('<', '\\u003c')}
const form=document.forms[0],main=document.querySelector('main')
const draw=()=>{main.textContent='';for(const c of cards){const s=document.createElement('section'),h=document.createElement('h2'),m=document.createElement('span'),p=document.createElement('p'),f=document.createElement('iframe')
h.textContent=c.title;m.textContent=c.meta;if(c.over)m.className='over';h.append(m);p.textContent=c.note;f.title=c.title
const code=form.reduced.checked?c.code.replace('@media (prefers-reduced-motion:reduce)','@media all'):c.code
const col=form.color.value
f.srcdoc='<!doctype html><html data-theme='+(form.dark.checked?'dark':'light')+'><style>body{margin:0;height:190px;display:grid;grid-template-columns:1fr 1fr;gap:8px;font:13px system-ui;background:'+(form.dark.checked?'#18181b;color:#ddd':'#fff;color:#333')+'}div[id]{border-radius:8px;overflow:hidden;background:'+(form.dark.checked?'#27272a':'#e4e4e7')+'}'+(col?':root{--ns-color:'+col+'}':'')+'#a{--ns-size:14px}#c{--ns-size:48px}</style><body><div id=a></div><div id=b></div><div id=c></div><div id=d></div><script>'+code.replaceAll('</'+'script','<\\\\/script')+'</'+'script><script>addEventListener("load",()=>{ns.show("Loading","#a");ns.show("Loading user","#b");ns.show("Wait","#c");ns.show("","#d")})</'+'script>'
s.append(h,p,f);main.append(s)}}
form.onchange=draw;let n=0;document.querySelector('#relabel').onclick=()=>{n++;for(const f of document.querySelectorAll('iframe'))f.contentWindow.ns.show(n%2?'Loading posts':'Loading user','#b')}
draw()
</script>`
fs.writeFileSync(path.join(out, 'index.html'), page)
