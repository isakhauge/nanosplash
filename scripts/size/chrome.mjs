// Compare computed styles in headless Chrome, after measure.mjs --out <folder>:
//   node scripts/size/chrome.mjs <folder>
// Set CHROME to the browser's path if it is not in the macOS default place.
// Lists the CSS properties that differ from the baseline in each variant.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pool } from './lib.mjs'

const chrome =
  process.env.CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const out = path.resolve(process.argv[2])

/** Runs in the page: every computed value of each splash element. */
const probe = `addEventListener('load', () => setTimeout(() => {
  const values = { scheme: matchMedia('(prefers-color-scheme: dark)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }
  for (const theme of ['', 'light', 'dark']) {
    document.documentElement.dataset.theme = theme
    ns.show('Hello'); ns.show('In', '#a'); ns.show('', '#b')
    for (const [host, el] of [['body', document.body], ['nested', a], ['empty', b]]) {
      const splash = el.querySelector(':scope > .ns')
      const parts = { host: el, splash, spinner: splash.querySelector('.nss'),
        svg: splash.querySelector('svg'), path: splash.querySelector('path'),
        label: splash.querySelector('.nst') }
      for (const [part, node] of Object.entries(parts)) {
        if (!node) continue
        for (const pseudo of part === 'host' ? ['', '::before'] : ['']) {
          const style = getComputedStyle(node, pseudo || null)
          for (const p of style)
            if (!p.startsWith('--'))
              values[[theme, host, part + pseudo, p].join('|')] = style.getPropertyValue(p)
        }
      }
    }
  }
  const pre = document.createElement('pre')
  pre.textContent = '@@' + btoa(unescape(encodeURIComponent(JSON.stringify(values)))) + '@@'
  document.body.replaceChildren(pre)
}, 0))`

function styles(name, flags) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ns-chrome-'))
  const page = path.join(dir, 'page.html')
  const code = fs.readFileSync(path.join(out, name, 'ns.iife.js'), 'utf8')
  fs.writeFileSync(
    page,
    `<!doctype html><body><div id=a style="width:300px;height:100px;border-radius:9px">x</div>
<div id=b style="width:300px;height:100px">x</div>
<script>${code.replaceAll('</script', '<\\/script')}</script><script>${probe}</script>`,
  )
  const child = spawn(chrome, [
    '--headless=new',
    '--no-first-run',
    '--disable-gpu',
    `--user-data-dir=${dir}/profile`,
    '--virtual-time-budget=100',
    ...flags,
    '--dump-dom',
    `file://${page}`,
  ])
  return new Promise((resolve, reject) => {
    let text = ''
    let log = ''
    child.stderr.on('data', (chunk) => (log += chunk))
    const timer = setTimeout(() => {
      child.kill()
      reject(
        Error(`${name}: no result from Chrome\n${text.slice(-500)}\n${log}`),
      )
    }, 15_000)
    child.on('error', reject)
    child.stdout.on('data', (chunk) => {
      text += chunk
      const found = text.match(/@@([\w+/=]+)@@/)
      if (!found) return
      clearTimeout(timer)
      child.on('close', () =>
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }),
      )
      child.kill()
      resolve(JSON.parse(Buffer.from(found[1], 'base64').toString()))
    })
  })
}

/** Follows `color`, so it only repeats that difference. */
const DERIVED =
  /^(border|outline|column-rule|row-rule|caret|text-decoration|text-emphasis|-webkit-text)-.*color$/

const SETTINGS = {
  // Blink's PreferredColorScheme: 0 is dark, 1 is light
  light: ['--blink-settings=preferredColorScheme=1'],
  reduced: [
    '--blink-settings=preferredColorScheme=1',
    '--force-prefers-reduced-motion',
  ],
  dark: ['--blink-settings=preferredColorScheme=0'],
}
const names = JSON.parse(
  fs.readFileSync(path.join(out, 'results.json'), 'utf8'),
).map((row) => row.name)

for (const [setting, flags] of Object.entries(SETTINGS)) {
  const all = await pool(names, 4, (name) =>
    // Chrome sometimes hangs while starting; one more try is enough
    styles(name, flags).catch(() => styles(name, flags)),
  )
  const base = all[0]
  console.log(
    `\n${setting}: ${Object.keys(base).length - 2} values, ` +
      `dark ${base.scheme}, reduced motion ${base.reduced}`,
  )
  all.forEach((values, i) => {
    const changed = {}
    for (const key of Object.keys(base)) {
      if (values[key] === base[key]) continue
      const [, , part, property] = key.split('|')
      if (DERIVED.test(property)) continue
      ;(changed[part] ??= new Set()).add(property)
    }
    const text = Object.entries(changed)
      .map(([part, set]) => `${part} { ${[...set].join(', ')} }`)
      .join('; ')
    console.log(`  ${names[i].padEnd(24)}${text || 'same'}`)
  })
}
