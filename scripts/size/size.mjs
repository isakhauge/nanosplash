// Sizes of a source tree against the budgets: node scripts/size/size.mjs [root]
import path from 'node:path'
import {
  BUDGET,
  FORMATS,
  PUBLISHED,
  ROOT,
  brotli,
  bundleAll,
  gzip,
  raw,
} from './lib.mjs'

const root = path.resolve(process.argv[2] ?? ROOT)
// The shipped ESM file holds a path comment relative to the working directory
process.chdir(root)

for (const minifyEs of [false, true]) {
  const codes = await bundleAll(root, { minifyEs })
  console.log(minifyEs ? '\nESM whitespace removed' : 'Shipped build settings')
  console.table(
    codes.map((code, i) => ({
      bundle: FORMATS[i],
      raw: raw(code),
      gzip: gzip(code),
      brotli: brotli(code),
      'vs 4.2.2': gzip(code) - PUBLISHED[i],
      budget: BUDGET[i],
      'over budget': gzip(code) - BUDGET[i],
    })),
  )
}
