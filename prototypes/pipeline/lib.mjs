// PROTOTYPE. Bundles one source and stylesheet with a chosen minifier.
import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { motions, sheet, source } from '../motion/motion.mjs'
const need = createRequire(path.resolve(process.argv[2]) + '/x.js')
const terser = need('terser'), swc = need('@swc/core')
export const out = path.join(import.meta.dirname, 'out'); fs.mkdirSync(out, { recursive: true })
export const base = { js: source(motions.pairF), css: sheet(motions.pairF.css) }
export async function bundle({ js, css }, format, min = 'terser') {
  const src = path.join(out, `entry-${format}.mjs`)
  fs.writeFileSync(src, format === 'iife' ? `import {useNs} from 'virtual:model';addEventListener('load',()=>{window.ns=useNs()})` : `export {useNs} from 'virtual:model'`)
  const ids = { 'virtual:model': js, 'virtual:css': 'export default ' + JSON.stringify(css), 'virtual:version': 'export const version="4.2.2"' }
  const oxc = min === 'oxc'
  const r = await build({ configFile: false, logLevel: 'error', mode: 'production', define: { TIMING: String(format !== 'iife') },
    plugins: [{ name: 'v', resolveId: (id) => (id in ids ? '\0' + id : null), load: (id) => ids[id.slice(1)] }],
    build: { write: false, minify: oxc, target: ['chrome125', 'firefox127', 'safari17.5'], lib: { entry: src, name: 'ns', formats: [format], fileName: () => 'x.js' }, rolldownOptions: { output: { ...(oxc && { minify: true }), generatedCode: { symbols: false } } } } })
  const code = [r].flat()[0].output[0].code
  if (oxc) return code.trim()
  if (min === 'swc') return (await swc.minify(code, { module: format !== 'iife', compress: { ecma: 2020, passes: 3 }, mangle: true, ecma: 2020 })).code
  return (await terser.minify(code, { module: format === 'es', toplevel: true, ecma: 2020, compress: { passes: 3, inline: 1, ecma: 2020 } })).code
}
