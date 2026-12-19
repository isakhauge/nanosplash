// THROWAWAY. Does the spinner stay in place while it moves?
//   node wobble.mjs <folder with playwright and pngjs> <channel,...> <4.1.5 ns.iife.js> <new ns.iife.js>
// Both spinners draw two opposite arcs here. That shape looks the same after half a turn, so its
// center of mass should stay still. "orbit" is the part that goes round once per turn: the wobble
// of issue 52. "other" is the largest remaining movement. Both in device pixels.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const need = createRequire(path.resolve(process.argv[2]) + '/x.js')
const { chromium } = need('playwright'), { PNG } = need('pngjs')
const STEPS = 24, WOBBLES = 0.03, STILL = 0.01 // chosen before the first run on Windows
const SPINNERS = [
  ['4.1.5 (control)', process.argv[4], '.ns circle{animation:none!important;stroke-dasharray:31.416!important}'],
  ['new', process.argv[5], '@keyframes turn{to{stroke-dashoffset:-21.991}}.ns svg{animation:turn 2s linear infinite!important;stroke-dasharray:5.498!important}'],
]
const html = `<!doctype html><style>body{margin:0}#a{position:absolute;left:10.3px;top:10.4px;width:301.7px;height:120.6px;--ns-bg:#fff;--ns-color:#000}</style><div id=a></div>`

function mass(png, k) {
  let sx = 0, sy = 0, sum = 0
  for (let y = Math.floor(35 * k); y < 107 * k; y++) for (let x = Math.floor(125 * k); x < 197 * k; x++) {
    const w = 255 - png.data[(y * png.width + x) * 4]; sx += w * (x + 0.5); sy += w * (y + 0.5); sum += w
  }
  return [sx / sum, sy / sum]
}
/** Split the path of the center into one turn per cycle, in either direction, and the rest. */
function split(points) {
  const n = points.length, m = [0, 1].map((i) => points.reduce((s, p) => s + p[i], 0) / n)
  const turn = (dir) => { let re = 0, im = 0; points.forEach((p, j) => { const a = (dir * 2 * Math.PI * j) / n, x = p[0] - m[0], y = p[1] - m[1]; re += x * Math.cos(a) + y * Math.sin(a); im += y * Math.cos(a) - x * Math.sin(a) }); return [re / n, im / n] }
  const f = [turn(1), turn(-1)]
  const rest = points.map((p, j) => { let x = p[0] - m[0], y = p[1] - m[1]; f.forEach(([re, im], i) => { const a = ((i ? -1 : 1) * 2 * Math.PI * j) / n; x -= re * Math.cos(a) - im * Math.sin(a); y -= re * Math.sin(a) + im * Math.cos(a) }); return Math.hypot(x, y) })
  return [Math.max(...f.map((v) => Math.hypot(...v))), Math.max(...rest)]
}

const rows = []
for (const channel of process.argv[3].split(',')) for (const scale of [1.25, 1.5]) for (const [name, file, css] of SPINNERS) {
  const browser = await chromium.launch({ channel, args: ['--window-size=500,400', `--force-device-scale-factor=${scale}`] })
  const page = await (await browser.newContext({ viewport: null })).newPage()
  await page.setContent(html)
  await page.evaluate((c) => { (0, eval)(c); dispatchEvent(new Event('load')); ns.show('', '#a') }, fs.readFileSync(file, 'utf8'))
  await page.addStyleTag({ content: css })
  const ratio = await page.evaluate(async () => {
    const own = (a) => a.effect.target.tagName === 'svg'
    document.getAnimations().filter((a) => !own(a)).forEach((a) => a.finish())
    window.spin = document.getAnimations().find(own); spin.pause(); return devicePixelRatio
  })
  const cdp = await page.context().newCDPSession(page), points = [], seen = new Set()
  for (let i = 0; i < STEPS; i++) {
    await page.evaluate((t) => new Promise((r) => { spin.currentTime = t; requestAnimationFrame(() => requestAnimationFrame(r)) }), (2000 * i) / STEPS)
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); seen.add(data)
    points.push(mass(PNG.sync.read(Buffer.from(data, 'base64')), ratio))
  }
  const [orbit, other] = split(points)
  rows.push({ browser: `${channel} ${browser.version()}`, scale: ratio, spinner: name, 'different frames': seen.size, orbit: +orbit.toFixed(3), other: +other.toFixed(3) })
  await browser.close()
}
console.table(rows)
const valid = rows.filter((r) => r.spinner !== 'new').every((r) => r.orbit > WOBBLES), still = rows.filter((r) => r.spinner === 'new').every((r) => r.orbit <= STILL && r['different frames'] > 1)
console.log(`control wobbles everywhere (over ${WOBBLES} px): ${valid}; new spinner stays in place (under ${STILL} px): ${still}`)
process.exitCode = valid && still ? 0 : 1
