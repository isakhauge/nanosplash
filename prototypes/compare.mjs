// PROTOTYPE. node prototypes/compare.mjs <published 4.2.2 ns.iife.js> <new ns.iife.js>
import fs from 'node:fs'
import path from 'node:path'
import { gzip } from '../scripts/size/lib.mjs'
const out = path.join(import.meta.dirname, 'out')
const [old, now] = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8'))
const cards = [['Nanosplash 4.2.2', 'Published version.', old], ['Half-size prototype', 'Built by vp build from the rewritten source.', now]]
  .map(([title, note, code]) => ({ title, note, code, meta: `CDN file ${gzip(code).toLocaleString('en')} B gzipped` }))
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset=utf-8><title>Nanosplash comparison</title><style>
body{font:15px/1.5 system-ui,sans-serif;margin:0 auto;padding:24px;background:#f4f4f5;color:#18181b;max-width:1240px}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;max-width:70ch}
form{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;position:sticky;top:0;background:#f4f4f5;padding:12px 0;z-index:1}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,540px),1fr));gap:16px}
section{background:#fff;border:1px solid #d4d4d8;border-radius:10px;padding:14px}h2{font-size:16px;margin:0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}h2 span{font-weight:400;font-size:13px;color:#52525b}h2 .over{color:#b91c1c}section p{margin:0 0 8px;font-size:13px;color:#52525b}iframe{width:100%;height:160px;border:0;border-radius:6px;display:block}</style>
<h1>Nanosplash: published version and half-size prototype</h1><p>Every box runs the real prototype bundle in step with the others. The loop shows a splash, changes the label twice and hides it.</p>
<form><label><input type=checkbox name=loop checked> Loop</label><label><input type=checkbox name=slow> Slow motion</label><label><input type=checkbox name=dark> Dark</label><button type=button data-a=show>Show</button><button type=button data-a=label>Change label</button><button type=button data-a=hide>Hide</button><output></output></form><main></main>
<script>const cards=${JSON.stringify(cards).replaceAll('<', '\\u003c')},form=document.forms[0],main=document.querySelector('main'),say=document.querySelector('output')
const draw=()=>{main.textContent='';for(const c of cards){const s=document.createElement('section'),h=document.createElement('h2'),m=document.createElement('span'),p=document.createElement('p'),f=document.createElement('iframe');h.textContent=c.title;m.textContent=c.meta;if(c.over)m.className='over';h.append(m);p.textContent=c.note;f.title=c.title
f.srcdoc='<!doctype html><html data-theme='+(form.dark.checked?'dark':'light')+'><style>body{margin:0;font:13px/1.5 system-ui;background:'+(form.dark.checked?'#27272a;color:#ddd':'#e4e4e7;color:#333')+'}#a{height:160px;box-sizing:border-box;padding:12px;overflow:hidden}</style><div id=a>Page content. A card with some text, so that the overlay has something to cover. A card with some text, so that the overlay has something to cover.</div><script>'+c.code.replaceAll('</'+'script','<\\\\/script')+'</'+'script>'
s.append(h,p,f);main.append(s)}}
const each=(g)=>{for(const f of document.querySelectorAll('iframe'))f.contentWindow.ns&&g(f.contentWindow.ns)};let n=0;const L=['Loading user','Loading posts','Almost done']
const act={show:()=>{n=0;each(x=>x.show(L[0],'#a'))},label:()=>{n++;each(x=>x.show(L[n%3],'#a'))},hide:()=>each(x=>x.hide())}
for(const b of form.querySelectorAll('button'))b.onclick=()=>{form.loop.checked=false;act[b.dataset.a]()}
const steps=['show','label','label','hide'];let i=0;setInterval(()=>{if(!form.loop.checked)return;const a=steps[i++%4];act[a]();say.textContent={show:'Showing',label:'Changing label',hide:'Hiding'}[a]},2000)
const rate=()=>{for(const f of document.querySelectorAll('iframe'))for(const a of f.contentDocument.getAnimations()){const r=form.slow.checked?.25:1;if(a.animationName!=='ns'&&a.animationName!=='nsDash'&&a.playbackRate!==r)a.playbackRate=r}requestAnimationFrame(rate)};rate()
form.dark.onchange=draw;draw()</script>`)
