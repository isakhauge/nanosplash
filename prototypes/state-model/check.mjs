// PROTOTYPE. node prototypes/state-model/check.mjs [published ns.cjs.js as control]
// Runs every bundle in prototypes/state-model/out through the same checks in headless Chrome.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const out = process.env.OUT ?? path.join(import.meta.dirname, 'out')
const files = fs.readdirSync(out).filter((f) => /\.(es|cjs|iife)\.js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(out, f), 'utf8')])
if (process.argv[2]) files.unshift(['4.2.2 (control).cjs.js', fs.readFileSync(process.argv[2], 'utf8')])

function client() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const eq = (a, b, m = '') => { if (!Object.is(a, b)) throw Error(`${m} got ${a}, wanted ${b}`) }
  const ok = (v, m) => { if (!v) throw Error(m) }
  const until = async (f, m) => { for (let i = 0; i < 100; i++) { if (f()) return; await sleep(20) } throw Error('timeout: ' + m) }
  const slot = (e) => e?.querySelector('.nst') ?? e?.lastElementChild
  const text = (e) => slot(e)?.textContent
  const T = {
    'ids, labels, null for a bad container': ({ api, q, d }) => {
      const a = api.show('A', '#a'), b = api.show('B', d.querySelector('#b'))
      ok(a > 0 && b > a, 'ids'); eq(text(q('#a>.ns')), 'A'); eq(text(q('#b>.ns')), 'B')
      eq(api.show('x', '#none'), null); eq(api.show() > b, true); eq(text(q('body>.ns')), '')
    },
    'recycling keeps id and element': ({ api, q, all }) => {
      const id = api.show('A'), el = q('.ns'); eq(api.show('B'), id); eq(q('.ns'), el); eq(all('.ns').length, 1)
    },
    'rapid labels end on the latest': async ({ api, q }) => {
      for (const l of ['A', 'B', 'C', 'D']) api.show(l); await until(() => text(q('.ns')) === 'D', 'label'); await sleep(700); eq(text(q('.ns')), 'D')
    },
    'a changed label is animated': async ({ api, q, d }) => {
      api.show('A'); await sleep(350); api.show('B'); ok(slot(q('.ns')).getAnimations().some((a) => a.playState === 'running'), 'no animation')
    },
    'hide is animated, then cleans the host': async ({ api, q }) => {
      const h = q('#a'), before = h.getAttribute('style').replace(/\s/g, ''), id = api.show('A', '#a'); eq(h.getAttribute('aria-busy'), 'true'); await sleep(50); api.hide(id); ok(q('#a>.ns'), 'removed at once'); await sleep(120); { const o = +getOpacity(q('#a>.ns')); ok(o > 0 && o < 1, 'no fade, opacity ' + o) }
      await until(() => !q('#a>.ns'), 'removal'); eq(h.className, ''); eq(h.hasAttribute('aria-busy'), false); eq(h.getAttribute('style').replace(/\s/g, ''), before)
    },
    'FIFO across nested hosts': async ({ api, q }) => {
      api.show('old', '#a'); api.show('new'); api.hide(); await until(() => !q('#a>.ns'), 'oldest'); eq(text(q('.ns')), 'new'); api.hide(); await until(() => !q('.ns'), 'second')
    },
    'FIFO skips a leaving splash': async ({ api, q, all }) => { api.show('A', '#a'); api.show('B', '#b'); api.hide(); api.hide(); await until(() => !all('.ns').length, 'both') },
    'hide all': async ({ api, all }) => { api.show('A', '#a'); api.show('B', '#b'); api.show('C'); api.hide('*'); await until(() => !all('.ns').length, 'all') },
    'hide with nothing, unknown id, twice': async ({ api, q }) => {
      api.hide(); api.hide(99); api.hide('*'); const id = api.show('A'); api.hide(99); api.hide(id); api.hide(id); await until(() => !q('.ns'), 'gone'); api.hide(id)
    },
    'show rescues a fading splash': async ({ api, q }) => {
      const id = api.show('A'); await sleep(50); api.hide(id); await sleep(100); eq(api.show('A'), id); await sleep(2200); ok(q('.ns'), 'lost'); eq(getOpacity(q('.ns')), '1')
      api.hide(id); await until(() => !q('.ns'), 'second hide')
    },
    'splash removed by other code': async ({ api, q }) => {
      const id = api.show('A'); q('.ns').remove(); api.hide(id); const n = api.show('B'); ok(n !== id, 'id'); eq(text(q('.ns')), 'B')
      api.hide(n); q('.ns').remove(); await sleep(450); ok(api.show('C'), 'C'); eq(text(q('.ns')), 'C')
    },
    'host removed by other code does not block FIFO': async ({ api, q }) => {
      api.show('zombie', '#a'); q('#a').remove(); api.show('B', '#b'); api.hide(); await until(() => !q('#b>.ns'), 'B stays')
    },
    'splash in a host attached later': async ({ api, d, q }) => {
      const h = d.createElement('div'); const id = api.show('A', h); api.show('B', '#b'); api.hide(); await sleep(400); d.body.append(h); eq(api.show('A2', h), id); api.hide(id); await until(() => !h.querySelector('.ns'), 'late host')
    },
    'foreign .ns is untouched': async ({ api, d, q }) => {
      const e = d.createElement('div'); e.className = 'ns'; e.textContent = 'mine'; d.body.prepend(e); const id = api.show('A'); ok(e.textContent === 'mine', 'changed'); api.hide('*'); api.hide(); await until(() => d.querySelectorAll('.ns').length === 1, 'own splash gone'); ok(e.isConnected, 'removed')
    },
    'first child, page order kept': ({ api, q }) => { api.show('A', '#a'); eq(q('#a').firstElementChild, q('#a>.ns')); eq(q('#a').lastElementChild.tagName, 'I') },
    'jobs: order, labels, results, sync start': async ({ api, q, all }) => {
      const seen = [], job = (v) => async () => { seen.push(text(q('.ns'))); return v }
      const p = api.show([['A', job(1)], ['B', job('two')]]); eq(all('.ns').length, 1); eq(JSON.stringify(await p), '[1,"two"]'); eq(seen.join(), 'A,B')
      eq(await api.show(['C', async () => 3]), 3); eq(JSON.stringify(await api.show([])), '[]'); eq(await api.show(['D', async () => 4], '#none'), 4); await until(() => !q('.ns'), 'gone')
    },
    'jobs: empty list and bad container hide nothing': async ({ api, q }) => { api.show('mine', '#a'); await api.show([]); await api.show(['D', async () => 4], '#none'); await sleep(400); ok(q('#a>.ns'), 'hidden') },
    'jobs: fail fast': async ({ api, q }) => {
      let late = 0, e; try { await api.show([['A', async () => { throw Error('boom') }], ['B', async () => late++]]) } catch (x) { e = x } eq(e?.message, 'boom'); eq(late, 0); await until(() => !q('.ns'), 'gone')
    },
    'showDelay: hide in time never shows': async ({ use, q }) => {
      if (!use) return; const n = use({ showDelay: 400, minDuration: 500 }); const id = n.show('A'); await sleep(100); eq(getOpacity(q('.ns')), '0'); n.hide(id); eq(q('.ns'), null)
    },
    'showDelay: appears afterwards': async ({ use, q }) => { if (!use) return; use({ showDelay: 200 }).show('A'); await sleep(50); eq(getOpacity(q('.ns')), '0'); await sleep(2400); eq(getOpacity(q('.ns')), '1') },
    'minDuration: waits, then leaves': async ({ use, q }) => {
      if (!use) return; const n = use({ minDuration: 900 }); const t = performance.now(); n.hide(n.show('A')); await sleep(500); ok(q('.ns'), 'too early'); eq(getOpacity(q('.ns')), '1', 'fading early')
      await until(() => !q('.ns'), 'gone'); ok(performance.now() - t >= 890, 'early')
    },
    'minDuration: show rescues': async ({ use, q }) => { if (!use) return; const n = use({ minDuration: 200 }); const id = n.show('A'); n.hide(id); eq(n.show('B'), id); await sleep(700); ok(q('.ns'), 'lost') },
    'instances share splashes, keep own timing': async ({ use, api, q }) => {
      if (!use) return; const n = use({ minDuration: 500 }); n.show('A', '#a'); api.show('B', '#b'); api.hide('*'); await until(() => !q('#b>.ns'), 'B'); ok(q('#a>.ns'), 'A early'); await until(() => !q('#a>.ns'), 'A')
    },
    'reduced motion: instant': ({ api, w, q }) => { w.matchMedia = () => ({ matches: true }); const id = api.show('A'); api.show('B'); eq(text(q('.ns')), 'B'); api.hide(id); eq(q('.ns'), null, 'sync removal') },
    'no Web Animations: instant': ({ api, w, q }) => { delete w.Element.prototype.animate; const id = api.show('A'); api.show('B'); eq(text(q('.ns')), 'B'); api.hide(id); eq(q('.ns'), null) },
    'no Web Animations: minDuration still waits': async ({ use, w, q }) => { if (!use) return; delete w.Element.prototype.animate; const n = use({ minDuration: 200 }); n.hide(n.show('A')); ok(q('.ns'), 'at once'); await until(() => !q('.ns'), 'gone') },
    'layout: covers its host, then the viewport': async ({ api, q, w, d }) => {
      d.body.style.height = '3000px'; w.scrollTo(0, 200); api.show('A', '#a'); api.show('B'); await sleep(300); const r = (e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join() }
      eq(r(q('#a>.ns')), r(q('#a'))); eq(r(q('body>.ns')), [0, 0, d.documentElement.clientWidth, w.innerHeight].join()); eq(w.scrollY, 200)
    },
    'page rule wins over a default': async ({ api, q, w, d }) => { const s = d.createElement('style'); s.textContent = ':root{--ns-color:rgb(1, 2, 3)}'; d.head.prepend(s); api.show('A'); eq(w.getComputedStyle(slot(q('.ns'))).color, 'rgb(1, 2, 3)') },
    'host with its own position keeps it': ({ api, q, w }) => { q('#b').style.cssText = ''; q('#b').className = 'card'; api.show('A', '#b'); eq(w.getComputedStyle(q('#b')).position, 'absolute') },
  }
  const getOpacity = (e) => e.ownerDocument.defaultView.getComputedStyle(e).opacity
  return async (files) => {
    const results = {}
    for (const [name, code] of files) {
      results[name] = Object.fromEntries(await Promise.all(Object.entries(T).map(async ([t, run]) => {
        const f = document.createElement('iframe'); f.width = 300; f.height = 150
        f.srcdoc = '<!doctype html><style>.card{position:absolute}body{margin:0}</style><body><div id=a style="width:200px;height:60px"><i>x</i></div><div id=b><i>y</i></div>'
        const loaded = new Promise((r) => (f.onload = r)); document.body.append(f); await loaded
        const w = f.contentWindow, d = w.document, errors = []; w.onerror = (m) => { errors.push(m) }; w.onunhandledrejection = (e) => { errors.push(String(e.reason)) }
        let use
        if (name.includes('.iife')) { w.eval(code); w.dispatchEvent(new w.Event('load')) } else { w.exports = {}; w.eval(name.includes('.es.') ? code.replace(/export\s*\{\s*([\w$]+) as useNs\s*\};?\s*$/, 'exports.useNs=$1') : code); use = w.exports.useNs }
        let r = 'ok'
        try { await run({ api: use ? use() : w.ns, use, w, d, q: (s) => d.querySelector(s), all: (s) => d.querySelectorAll(s) }); if (errors.length) r = errors[0] } catch (e) { r = e.message }
        f.remove(); return [t, r]
      })))
    }
    await fetch('/done', { method: 'POST', body: JSON.stringify(results) })
  }
}
// BROWSER=firefox|webkit uses Playwright from the folder $PW; BROWSER=url only prints the address
const { BROWSER, PW } = process.env
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ns-proto-'))
let chrome
const server = http.createServer((q, s) => {
  if (q.url === '/files') return s.end(JSON.stringify(files))
  if (q.url !== '/done') return s.setHeader('content-type', 'text/html').end(`<!doctype html><body><script>fetch('/files').then(r=>r.json()).then((${client})())</script>`)
  let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
    s.end(); const r = JSON.parse(b); let bad = 0
    for (const [n, t] of Object.entries(r)) { const f = Object.entries(t).filter(([, v]) => v !== 'ok'); bad += f.length; console.log(`${n}: ${Object.keys(t).length - f.length}/${Object.keys(t).length}`); for (const [k, v] of f) console.log(`    ${k}: ${v}`) }
    if (BROWSER) { const end = () => { fs.rmSync(profile, { recursive: true }); process.exit() }; return chrome ? chrome.close().then(end) : end() }
    chrome.on('exit', () => { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); process.exit() }); chrome.kill()
  })
}).listen(0, '127.0.0.1', async () => {
  const url = `http://127.0.0.1:${server.address().port}/`
  if (BROWSER) {
    setTimeout(() => { console.log('TIMED OUT'); chrome?.close(); process.exit(1) }, 240000)
    if (BROWSER === 'url') return console.log(url)
    chrome = await createRequire(path.resolve(PW) + '/x.js')('playwright')[BROWSER].launch({ executablePath: process.env.EXE })
    console.log(BROWSER, chrome.version())
    return (await chrome.newPage({ viewport: { width: 1600, height: 2000 } })).goto(url)
  }
  chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-first-run', '--window-size=1600,2000', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' })
  setTimeout(() => { console.log('TIMED OUT'); chrome.kill(); process.exit(1) }, 240000)
})
