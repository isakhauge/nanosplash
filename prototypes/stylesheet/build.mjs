// PROTOTYPE. node prototypes/stylesheet/build.mjs <folder with terser>
import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { gzip, BUDGET, FORMATS } from '../../scripts/size/lib.mjs'
import { models } from '../state-model/gen.mjs'
import { base, css } from './css.mjs'
const terser = createRequire(path.resolve(process.argv[2]) + '/x.js')('terser')
const out = path.join(import.meta.dirname, 'out')
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out)
const define = { HOST_CLASS: 'false', PSEUDO: 'false', INLINE_STYLE: 'true', HOLD_DELAY: 'false' }
export async function bundle(sheet, tags, format) {
  let model = models.list
  if (tags) model = model.replace('<div class=nss></div><div class=nst></div>', '<i></i><p></p>')
  const src = path.join(out, `entry-${format}.js`)
  fs.writeFileSync(src, format === 'iife' ? `import {useNs} from 'virtual:model';addEventListener('load',()=>{window.ns=useNs()})` : `export {useNs} from 'virtual:model'`)
  const ids = { 'virtual:model': model, 'virtual:css': 'export default ' + JSON.stringify(sheet), 'virtual:version': 'export const version="4.2.2"' }
  const r = await build({
    configFile: false, logLevel: 'error', mode: 'production', define: { ...define, TIMING: String(format !== 'iife') },
    plugins: [{ name: 'v', resolveId: (id) => (id in ids ? '\0' + id : null), load: (id) => ids[id.slice(1)] }],
    build: { write: false, minify: false, target: ['chrome125', 'firefox127', 'safari17.5'],
      lib: { entry: src, name: 'ns', formats: [format], fileName: () => 'x.js' }, rolldownOptions: { output: { generatedCode: { symbols: false } } } },
  })
  return (await terser.minify([r].flat()[0].output[0].code, { module: format === 'es', toplevel: true, ecma: 2020, compress: { passes: 3, inline: 1, ecma: 2020 } })).code
}
const core = { fallbacks: true, lightDark: true, em: true }
const all = { ...core, anyTheme: true, tags: true, place: true, nested: true, oneShadow: true }
const safe = { ...core, place: true, nested: true, oneShadow: true }
const V = { 'final same look': safe, 'final one cap': { ...safe, oneCap: true }, 'final one cap flat': { ...safe, oneCap: true, nested: false },
   'stand-in from #72': {},
  '+ em': { em: true }, '+ short tags': { tags: true }, '+ place shorthands': { place: true }, '+ nesting': { nested: true },
  '+ one shadow size': { oneShadow: true }, '+ margin, no :empty': { emptyGap: true },
  '+ var() fallbacks, light-dark()': { fallbacks: true, lightDark: true }, 'core: fallbacks, light-dark, em': core }
for (const k of ['anyTheme', 'tags', 'place', 'nested', 'oneShadow', 'emptyGap']) V['core + ' + k] = { ...core, [k]: true }
V['everything'] = all
for (const k of ['anyTheme', 'tags', 'place', 'nested', 'oneShadow']) V['everything - ' + k] = { ...all, [k]: false }
V['everything + emptyGap'] = { ...all, emptyGap: true }
for (const k of ['noShadow', 'noBlur', 'noPrefix', 'noDark', 'noEllipsis', 'noReduced']) V['everything, ' + k] = { ...all, [k]: true }
const rows = {}; const first = [1343, 1339, 1297]
for (const [name, o] of Object.entries(V)) {
  const sheet = css({ ...base, ...o }); const s = []
  for (const f of FORMATS) { const c = await bundle(sheet, o.tags, f); fs.writeFileSync(path.join(out, name.replace(/\W+/g, '-') + '.' + f + '.js'), c); s.push(gzip(c)) }
  rows[name] = { ESM: s[0], CJS: s[1], IIFE: s[2], 'CJS change': s[1] - first[1], 'CJS room': BUDGET[1] - s[1] }
}
console.table(rows)
