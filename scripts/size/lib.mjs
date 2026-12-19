// Build a copy of the repository and report bundle sizes. See
// docs/research/byte-costs.md for how to run the scripts in this folder.
import { build } from 'vite'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'

process.env.NODE_ENV = 'production'

export const ROOT = path.resolve(import.meta.dirname, '../..')
export const FORMATS = ['es', 'cjs', 'iife']
/** Published 4.2.2 files, and the budgets from issue 64. Gzipped bytes. */
export const PUBLISHED = [2870, 2696, 2696]
export const BUDGET = [1435, 1348, 1348]

const bytes = (code) => Buffer.from(code)
export const raw = (code) => bytes(code).length
export const gzip = (code) => zlib.gzipSync(bytes(code), { level: 9 }).length
export const brotli = (code) => zlib.brotliCompressSync(bytes(code)).length

/**
 * Bundle one format of the repository copy at `root`, in memory.
 * `minifyEs` also removes the ESM whitespace, which the shipped build keeps.
 */
export async function bundle(root, format, { minifyEs = true } = {}) {
  const result = await build({
    root,
    configFile: false,
    logLevel: 'error',
    mode: 'production',
    resolve: { alias: { '@': path.join(root, 'src') } },
    build: {
      write: false,
      lib: {
        entry: format === 'iife' ? 'src/iife.ts' : 'src/composables/ns.ts',
        name: 'ns',
        formats: [format],
        fileName: (f) => `ns.${f}.js`,
      },
      rolldownOptions: { output: minifyEs ? { minify: true } : {} },
    },
  })
  const { output } = [result].flat()[0]
  if (output.length !== 1) throw Error(`expected 1 file, got ${output.length}`)
  return output[0].code
}

/** Bundle all three formats, one after the other. */
export async function bundleAll(root, options) {
  const codes = []
  for (const format of FORMATS) codes.push(await bundle(root, format, options))
  return codes
}

/** Copy what the build and the tests need to a new temporary folder. */
export function copyRepo() {
  const dir = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'ns-size-')),
  )
  for (const item of ['src', 'types', 'tests', 'package.json']) {
    fs.cpSync(path.join(ROOT, item), path.join(dir, item), { recursive: true })
  }
  for (const item of ['vite.config.ts', 'tsconfig.json']) {
    fs.cpSync(path.join(ROOT, item), path.join(dir, item))
  }
  fs.symlinkSync(
    path.join(ROOT, 'node_modules'),
    path.join(dir, 'node_modules'),
  )
  return dir
}

/** Run a program; resolve with its exit code and output, never reject. */
export const run = (file, args, options = {}) =>
  new Promise((resolve) =>
    execFile(
      file,
      args,
      { timeout: 120_000, maxBuffer: 1 << 26, ...options },
      (error, stdout, stderr) =>
        resolve({ ok: !error, stdout, stderr, message: error?.message }),
    ),
  )

/** Map with at most `limit` tasks running at once, keeping the order. */
export async function pool(items, limit, task) {
  const results = []
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await task(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}
