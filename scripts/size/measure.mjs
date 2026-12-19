// Remove features one by one and report what each costs. From the repo root:
//   node scripts/size/measure.mjs [--no-tests] [--out <folder>] [variant ...]
// `--out` keeps the generated sources, the bundles and results.json.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BUDGET,
  FORMATS,
  PUBLISHED,
  ROOT,
  brotli,
  bundleAll,
  copyRepo,
  gzip,
  pool,
  raw,
  run,
} from './lib.mjs'
import { VARIANTS, writeVariant } from './variants.mjs'

const args = process.argv.slice(2)
const flag = (name) => {
  const i = args.indexOf(name)
  return i >= 0 && args.splice(i, 1).length > 0
}
const runTests = !flag('--no-tests')
const outAt = args.indexOf('--out')
const out = outAt >= 0 ? path.resolve(args.splice(outAt, 2)[1]) : undefined
const wanted = VARIANTS.filter(
  (v) => v.name === 'baseline' || !args.length || args.includes(v.name),
)
const bin = (name) => path.join(ROOT, 'node_modules/.bin', name)
const smokeScript = path.join(import.meta.dirname, 'smoke.mjs')

/** Names of the repository tests that fail, or the reason they did not run. */
async function repoTests(dir) {
  const report = path.join(dir, 'report.json')
  const result = await run(
    bin('vp'),
    [
      'test',
      'run',
      '--coverage.enabled=false',
      '--reporter=json',
      `--outputFile=${report}`,
    ],
    { cwd: dir },
  )
  if (!fs.existsSync(report)) return [`did not run: ${result.message}`]
  const { testResults } = JSON.parse(fs.readFileSync(report, 'utf8'))
  return testResults.flatMap((f) =>
    f.assertionResults.length
      ? f.assertionResults
          .filter((t) => t.status === 'failed')
          .map((t) => t.title)
      : [`did not run: ${f.message}`],
  )
}

/** Type errors in the variant's own source, such as code left unused. */
async function typeErrors(dir) {
  const { stdout } = await run(bin('tsc'), ['--pretty', 'false'], { cwd: dir })
  return stdout.split('\n').filter((line) => line.startsWith('src/'))
}

async function smoke(dir, codes) {
  return Promise.all(
    codes.map(async (code, i) => {
      const file = path.join(dir, `ns.${FORMATS[i]}.js`)
      fs.writeFileSync(file, code)
      const result = await run('node', [smokeScript, file, FORMATS[i]])
      return result.ok ? JSON.parse(result.stdout) : { crash: result.stderr }
    }),
  )
}

async function measure({ group, name, removed }) {
  const dir = copyRepo()
  try {
    const on = writeVariant(dir, removed)
    const codes = await bundleAll(dir)
    const [checks, types, tests] = await Promise.all([
      smoke(dir, codes),
      typeErrors(dir),
      runTests ? repoTests(dir) : [],
    ])
    if (out) {
      const keep = path.join(out, name)
      fs.mkdirSync(keep, { recursive: true })
      fs.cpSync(path.join(dir, 'src'), path.join(keep, 'src'), {
        recursive: true,
      })
      codes.forEach((code, i) =>
        fs.writeFileSync(path.join(keep, `ns.${FORMATS[i]}.js`), code),
      )
    }
    return {
      group,
      name,
      removed: Object.keys(on).filter((f) => !on[f]),
      gzip: codes.map(gzip),
      brotli: codes.map(brotli),
      raw: codes.map(raw),
      // The script with an empty stylesheet
      jsOnly: codes.map((c) =>
        gzip(c.replace(/(@keyframes ns|:where\()[^`]*?\}(?=`|<\/style>)/, '')),
      ),
      lost: [
        ...new Set(
          checks.flatMap((c) =>
            Object.entries(c)
              .filter(([, result]) => result !== 'ok')
              .map(([check]) => check),
          ),
        ),
      ],
      errors: checks,
      types,
      tests,
      codes,
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

// The templates must still describe the real source
const shipped = await bundleAll(ROOT)
const rows = await pool(
  wanted,
  Math.max(1, Math.floor(os.availableParallelism() / 3)),
  measure,
)
const [base] = rows
base.codes.forEach((code, i) => {
  if (code !== shipped[i])
    throw Error(`source/ no longer matches src/ (${FORMATS[i]})`)
})
console.log('Baseline bundles are identical to a build of src/.')
console.log(`Published 4.2.2: ${PUBLISHED.join(' / ')}`)
console.log(`Baseline here:   ${base.gzip.join(' / ')} (ESM minified)`)
console.log(`Budget:          ${BUDGET.join(' / ')}\n`)

for (const row of rows) {
  const saved = row.gzip.map((g, i) => base.gzip[i] - g)
  console.log(
    `${row.group.padEnd(13)}${row.name.padEnd(22)}` +
      `saves ${saved.join('/').padEnd(16)} gzip ${row.gzip.join('/').padEnd(16)}` +
      `raw ${row.raw.join('/').padEnd(16)} js ${row.jsOnly.join('/').padEnd(16)} tests failing ${row.tests.length}`,
  )
  const unexpected = row.lost.filter((l) => !base.lost.includes(l))
  if (unexpected.length) console.log(`    lost: ${unexpected.join('; ')}`)
  if (row.types.length) console.log(`    types: ${row.types.join('\n    ')}`)
  delete row.codes
}
console.log(`\nChecks that already fail in 4.2.2: ${base.lost.join('; ')}`)
if (out)
  fs.writeFileSync(
    path.join(out, 'results.json'),
    JSON.stringify(rows, null, 2),
  )
