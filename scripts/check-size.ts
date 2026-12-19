/**
 * Print the gzipped size of each bundle and fail when one is over its limit.
 * The limits are half of the 4.2.2 sizes. Raise one only on purpose.
 *
 * Run via: bun run build
 */
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const LIMITS = { es: 1435, cjs: 1348, iife: 1348 }

for (const [format, limit] of Object.entries(LIMITS)) {
  const file = new URL(`../dist/${format}/ns.${format}.js`, import.meta.url)
  const size = gzipSync(readFileSync(file), { level: 9 }).length
  const over = size > limit
  if (over) process.exitCode = 1
  console.log(
    `${over ? 'FAIL' : 'ok  '} ${format}: ${size} B gzipped, limit ${limit} B`,
  )
}
