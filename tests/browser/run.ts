/// <reference types="node" />
/**
 * Show a splash in a real browser, with the system set to light and to dark,
 * and read its colors and its motion. jsdom does not know light-dark(). Uses the
 * Chrome that is installed; set CHROME to use another Chromium browser.
 *
 * Run after a build, via: bun run test:browser
 */
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const chrome =
  process.env.CHROME ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find((file) => existsSync(file))
if (!chrome) throw new Error('Chrome not found. Set CHROME to its path.')

const root = path.resolve(import.meta.dirname, '../..')
const bundle = readFileSync(path.join(root, 'dist/iife/ns.iife.js'), 'utf8')
const cases = readFileSync(path.join(import.meta.dirname, 'cases.js'), 'utf8')
const folder = mkdtempSync(path.join(tmpdir(), 'nanosplash-browser-'))
const page = path.join(folder, 'page.html')

type Result = { name: string; actual: string; expected: string }

try {
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><title>cases</title>
<body><script>${bundle}</script><script>${cases}</script>`,
  )
  // Chrome's own numbers for the color scheme of the system
  for (const [system, scheme] of Object.entries({ dark: 0, light: 1 })) {
    const html = execFileSync(
      chrome,
      [
        '--headless',
        '--no-sandbox',
        '--no-first-run',
        `--user-data-dir=${path.join(folder, system)}`,
        `--blink-settings=preferredColorScheme=${scheme}`,
        '--dump-dom',
        pathToFileURL(page).href,
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 },
    )
    const json = /<title>(.*?)<\/title>/s.exec(html)?.[1] ?? ''
    const { seen, results } = JSON.parse(decodeURIComponent(json)) as {
      seen: string
      results: Result[]
    }
    if (seen !== system) throw new Error(`The system is ${seen}, not ${system}`)
    for (const { name, actual, expected } of results) {
      const ok = actual === expected
      if (!ok) process.exitCode = 1
      console.log(`${ok ? 'ok  ' : 'FAIL'} system ${system}: ${name}`)
      if (!ok) console.log(`     ${actual}, expected ${expected}`)
    }
  }
} finally {
  rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
}
