// PROTOTYPE. node prototypes/state-model/build.mjs <folder with terser>
// Builds every model, prints gzipped sizes and writes bundles to prototypes/state-model/out.
import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { gzip, BUDGET, FORMATS } from '../../scripts/size/lib.mjs'
import { models } from './gen.mjs'
import { css } from './css.mjs'
const dir = import.meta.dirname
const terser = createRequire(path.resolve(process.argv[2]) + '/x.js')('terser')
const out = path.join(dir, 'out')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out)
export const base = { HOST_CLASS: true, PSEUDO: false, INLINE_STYLE: false, HOLD_DELAY: false }
const variants = []
for (const m of Object.keys(models)) variants.push([m, m, base])
variants.push(['list, host pseudo-element', 'list', { ...base, PSEUDO: true }])
variants.push(['list, style in splash', 'list', { ...base, INLINE_STYLE: true }])
variants.push(['list, no host class', 'list', { ...base, HOST_CLASS: false }])
variants.push(['list, fade holds', 'list', { ...base, HOLD_DELAY: true }])
for (const m of ['query', 'list', 'records'])
  variants.push([m + ', style in splash, no host class', m, { ...base, HOST_CLASS: false, INLINE_STYLE: true }])

async function bundle(model, flags, format, keepTiming, oxc) {
  const src = path.join(out, `entry-${format}.js`)
  const entry = format === 'iife'
    ? `import {useNs} from 'virtual:model';addEventListener('load',()=>{window.ns=useNs()})`
    : `export {useNs} from 'virtual:model'`
  fs.writeFileSync(src, entry)
  const ids = {
    'virtual:model': models[model],
    'virtual:css': 'export default ' + JSON.stringify(css(flags)),
    'virtual:version': 'export const version="4.2.2"',
  }
  const define = { TIMING: String(format !== 'iife' || !!keepTiming) }
  for (const k in flags) define[k] = String(flags[k])
  const r = await build({
    configFile: false, logLevel: 'error', mode: 'production', define,
    plugins: [{ name: 'v', resolveId: (id) => (id in ids ? '\0' + id : null), load: (id) => ids[id.slice(1)] }],
    build: {
      write: false, minify: !!oxc, target: ['chrome125', 'firefox127', 'safari17.5'],
      lib: { entry: src, name: 'ns', formats: [format], fileName: () => 'x.js' },
      rolldownOptions: { output: { ...(oxc && { minify: true }), generatedCode: { symbols: false } } },
    },
  })
  const code = [r].flat()[0].output[0].code
  if (oxc) return code
  const t = await terser.minify(code, {
    module: format === 'es', toplevel: true, ecma: 2020,
    compress: { passes: 3, inline: 1, ecma: 2020 },
  })
  return t.code
}
const rows = {}
for (const [name, model, flags] of variants) {
  const sizes = []
  for (const f of FORMATS) {
    const code = await bundle(model, flags, f)
    fs.writeFileSync(path.join(out, name.replace(/\W+/g, '-') + '.' + f + '.js'), code)
    sizes.push(gzip(code))
  }
  const extra = { 'CJS, Oxc': gzip(await bundle(model, flags, 'cjs', true, true)), 'IIFE with timing': gzip(await bundle(model, flags, 'iife', true)) }
  rows[name] = { ESM: sizes[0], CJS: sizes[1], IIFE: sizes[2], 'CJS vs budget': sizes[1] - BUDGET[1], 'CSS alone': gzip(css(flags)), ...extra }
}
console.table(rows)
