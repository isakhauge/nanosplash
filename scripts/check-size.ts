/**
 * Print the gzipped size of each bundle and fail when one is over its limit.
 * The limits stand just above today's sizes. Raise one only on purpose. Above
 * 1449 B, "1.4 kB" in the README, its size card and the demo page is wrong.
 *
 * Run via: bun run build
 */
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const LIMITS = { es: 1420, cjs: 1420, iife: 1380 }

for (const [format, limit] of Object.entries(LIMITS)) {
  const file = new URL(`../dist/${format}/ns.${format}.js`, import.meta.url)
  const size = gzipSync(readFileSync(file), { level: 9 }).length
  const over = size > limit
  if (over) process.exitCode = 1
  console.log(
    `${over ? 'FAIL' : 'ok  '} ${format}: ${size} B gzipped, limit ${limit} B`,
  )
}
