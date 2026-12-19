# Build settings and gzip-aware code patterns

Research for [issue 66](https://github.com/isakhauge/nanosplash/issues/66), part of [the size map](https://github.com/isakhauge/nanosplash/issues/64). Measured on 2026-12-19 at commit `d4aeb37` (4.2.2).

## Answer

Build settings and behaviour-preserving patterns help, but they cannot reach the budget. The best combination measured cuts 447 B (ESM), 279 B (CJS) and 264 B (IIFE). The budget needs cuts of 1,435 B, 1,348 B and 1,348 B, so at least 69% of the reduction must come from removing or redesigning code and CSS.

All sizes are bytes of the whole bundle after `zlib.gzipSync(…, { level: 9 })`. Negative numbers are savings against 4.2.2.

| Change | ESM | CJS | IIFE | Risk |
| --- | --- | --- | --- | --- |
| **4.2.2 baseline** | **2870** | **2696** | **2696** | Reproduced exactly |
| Remove ESM whitespace (Oxc, `output.minify: true`) | -208 | 0 | 0 | Low. The bundle has no pure annotations to lose |
| Drop `Symbol.toStringTag` from CJS | 0 | -28 | 0 | Low. `require('nanosplash')` no longer stringifies as `[object Module]` |
| Oxc, both rows above, plus mangled `ns*` fields | -279 | -98 | -72 | Medium. See [Property mangling](#property-mangling) |
| Terser through Vite (3 passes, `inline: 1`) | -303 | -134 | -106 | Low to medium. One new dev dependency |
| Terser as above, plus mangled fields | -346 | -177 | -150 | Medium |
| SWC as an extra step, plus mangled fields | -375 | -206 | -183 | Medium. Vite has no built-in SWC minifier |
| Terser, mangled fields and the code patterns below | -429 | -260 | -231 | Medium |
| **SWC, mangled fields and the code patterns below** | **-447** | **-279** | **-264** | Medium |
| Remove `-webkit-backdrop-filter` | -10 | -8 | -9 | **Do not do this yet.** Safari 17 loses the blur |
| csso or clean-css directly on `ns.css` | -120 | -115 | -120 | **Broken.** They delete the overlay's CSS |

The Terser and SWC rows also include the CJS `toStringTag` change. The last two rows are measured against the bundle with whitespace removed (2662 / 2696 / 2696).

### Recommendations

1. Minify the ESM bundle fully, and add `"sideEffects": false` to `package.json`.
2. Use Terser through Vite's own `build.minify: 'terser'`. It beats Oxc by 95 to 106 B without property mangling, and by 67 to 79 B with it. SWC gains a further 16 to 33 B but needs a custom plugin.
3. Design the new code so that state does not need long property names. Mangling is then unnecessary. If `ns*` fields remain, mangle them with the narrow pattern `/^ns[A-Z]/`.
4. Keep Lightning CSS and the `-webkit-backdrop-filter` line.
5. Treat differences below about 10 B as noise until the design is final. Choose the minifier again at that point, because the ranking depends on the code.

## How this was checked

- **Measured** means built from this repository's source with the installed Vite+ 1.11.1 (Vite 8.4, Rolldown 1.5.1).
- **Smoke test.** Every bundle in the tables ran in jsdom 31.3.0, with and without a stubbed `Element.animate`: show, relabel, hide by id, FIFO and `'*'`, nested hosts, jobs, a failing job, `showDelay` and `minDuration`. Failures are marked.
- **Computed styles.** Twelve combined IIFE bundles, plus two from the declaration-order search, matched the baseline on all 23,040 computed property values in headless Chrome 159. This covered `body` and nested hosts, the light theme and `data-theme="dark"`. The csso bundle was included as a control and was caught with 140 differences.
- **Existing tests.** All 63 repository tests pass with the source patterns applied. The 100% coverage threshold then fails, because helpers that are no longer used remain in `dom-utils.ts`. They would have to be deleted.
- **Not checked.** Nothing ran in Safari or Firefox. Reduced motion and the operating system's dark mode were not compared in a browser. The single-change bundles only had the jsdom test, not the Chrome comparison.

## Why the ESM bundle is larger

Vite does this deliberately. Its documentation says that `build.minify` does not remove whitespace for the `es` format in library mode, because doing so removes pure annotations and breaks tree-shaking ([Vite build options](https://vite.dev/config/build-options#build-minify)). In the installed source (`vite/dist/vite/node/chunks/node.js`), `resolvedMinify` becomes `{ compress: true, mangle: true, codegen: false }` for ES library builds and `true` otherwise.

A user-supplied `output.minify` takes precedence, so this is enough:

```ts
build: { rolldownOptions: { output: { minify: true } } }
```

The concern does not apply to Nanosplash. The shipped ESM bundle contains **no** pure annotations. Its one comment is `// src/utils/dom-utils.ts`.

Measured bytes (raw) left in a consumer's bundle:

| ESM variant | `sideEffects` | Unused import: esbuild / Rolldown / Rollup / webpack | Used import: esbuild / Rolldown / Rollup (unminified) / webpack |
| --- | --- | --- | --- |
| Current | not set | 156 / 120 / 16 / 38 | 6323 / 6294 / 7283 / 6201 |
| Whitespace removed | not set | 156 / 120 / 16 / 38 | 6323 / 6294 / 6305 / 6294 |
| Whitespace removed | `false` | 16 / 15 / 16 / 38 | 6323 / 6294 / 6305 / 6294 |

Removing whitespace does not change tree-shaking. Setting `sideEffects: false` lets esbuild and Rolldown remove the last 100 to 140 B of an unused import. It is accurate, since importing the module touches neither the page nor any global. It does not affect the bundle sizes in the budget.

Consumers who minify their own application already strip this whitespace. The 208 B saving is real for the published file and for direct CDN use of the ESM file, but mostly not for bundled applications.

## JavaScript minifiers

Each minifier received the same unminified bundle with the CSS already minified by Lightning CSS.

| Minifier | ESM | CJS | IIFE |
| --- | --- | --- | --- |
| Oxc (in use, whitespace removed) | 2662 | 2696 | 2696 |
| esbuild 0.28.2 | 2686 | 2732 | 2715 |
| Terser 5.51.4, 1 pass | 2614 | 2654 | 2637 |
| Terser, 3 passes | 2569 | 2608 | 2699 |
| Terser, 10 passes | 2560 | 2599 | 2699 |
| Terser, 3 passes, all `unsafe*` options | 2571 | 2611 | 2662 |
| Terser, 3 passes, `inline: 1`, `toplevel` | 2567 | 2606 | 2590 |
| SWC 1.16.31, 3 passes, module mode | 2550 | 2591 | 2572 |

- **Passes.** Three Terser passes save about 45 B over one. Ten save only 9 B more. `maxIterations: 10` in Oxc changes nothing.
- **More passes can hurt.** With the default `inline`, three passes made the IIFE *larger* (2699 against 2637). `inline: 1` fixes it. Always compare all three bundles.
- **Unsafe options are not worth it.** They make the ESM and CJS bundles 2 to 3 B larger. The IIFE shrinks by 37 B with the default `inline`, but `inline: 1` alone saves 109 B there. Terser says `unsafe` "might break code logic in certain contrived cases" ([Terser README](https://github.com/terser/terser#compress-options)).
- **Oxc's side-effect assumptions break the library.** Setting `propertyWriteSideEffects: false` together with the two related options saved 3 to 6 B, and the smoke test failed. Assuming only that reads and globals have no effects saved 0 to 4 B and passed.
- **Documentation claim.** Vite says Oxc compresses only 0.5 to 2% worse than Terser ([Vite build options](https://vite.dev/config/build-options#build-minify)). Here the gap is 3.7 to 4.1% with tuned Terser options.
- `build.minify: 'esbuild'` is deprecated ([Vite build options](https://vite.dev/config/build-options#build-minify)) and is also the largest here.
- SWC's IIFE result benefits from specialising `useNs()` for its single call without options. The timing defaults become constant zeros there. That is correct for the CDN script.

Exact Vite configuration measured for the Terser row (2567 / 2562 / 2590, or 2524 / 2519 / 2546 with `mangle`). Unlike Oxc, Vite's Terser path removes the ESM whitespace without extra settings:

```ts
build: {
  minify: 'terser',
  terserOptions: {
    toplevel: true,
    compress: { passes: 3, inline: 1, ecma: 2020 },
    // optional: mangle: { properties: { regex: /^ns[A-Z]/ } },
  },
  rolldownOptions: { output: { generatedCode: { symbols: false } } },
}
```

### Property mangling

Mangling `/^ns[A-Z]/` saves 43 to 59 B with Terser or SWC, and 70 to 72 B with Oxc. Oxc supports it through `output.minify.mangleProps` ([Oxc mangling guide](https://oxc.rs/docs/guide/usage/minifier/mangling)).

- All three projects document limits. Terser says property mangling "WILL BREAK YOUR CODE" unless used with care ([Terser README](https://github.com/terser/terser#mangle-properties-options)). esbuild says it "can break your code in subtle ways" ([esbuild API](https://esbuild.github.io/api/#mangle-props)). Oxc says to mangle only properties owned by the code being minified.
- The pattern matches the state fields on the splash element and the keys of `ClassNames` and `Selectors`. It does not match the public `show`, `hide` and `version`, or any DOM property.
- The fields sit on real DOM elements, so a short name could collide with a DOM property. The names chosen here were single letters, and the smoke test passed.
- `nsId` stops being readable on the element. The documentation only describes it as the value returned by `show()`, which is unaffected. The type `INSElement` does mention it.
- Two copies of Nanosplash on one page, such as two versions or ESM plus CDN, can recycle each other's `.ns` elements. Mangled names may then differ between copies. This was reasoned, not tested.

## CSS minification

| Pipeline | ESM | CJS | IIFE | Result |
| --- | --- | --- | --- | --- |
| Lightning CSS through Vite (in use) | 2662 | 2696 | 2696 | Reference |
| Lightning CSS, targets set to today's minimum browsers | 2669 | 2703 | 2702 | Correct, larger: nesting is kept |
| Lightning CSS, then cssnano 10.2.0 | 2656 | 2690 | 2689 | Equivalent values, 6 to 7 B |
| Lightning CSS, then csso 5.0.5 | 2659 | 2696 | 2695 | Equivalent, 0 to 3 B |
| cssnano alone | 2642 | 2679 | 2677 | **Drops `-webkit-backdrop-filter`**, so Safari 17 loses the blur |
| cssnano alone, prefix put back | 2654 | 2690 | 2689 | Equivalent values, 6 to 8 B |
| esbuild CSS | 2674 | 2712 | 2708 | Correct, larger |
| csso alone | 2542 | 2581 | 2576 | **Loses 22 declarations**, and the prefix |
| clean-css 5.3.3 alone, level 2 | 2546 | 2589 | 2580 | **Loses or changes about 28 declarations**, and the prefix |

**The trap.** `ns.css` uses nested rules. csso and clean-css do not handle them and silently drop the `.nsh::before` overlay block. The result looks like the best saving in this whole study. The jsdom smoke test did *not* notice; only the declaration comparison and Chrome did. Never accept a CSS saving without a style comparison.

A second CSS minifier after Lightning CSS is not worth a dependency. cssnano alone looks better, at 17 to 20 B, but 11 to 12 B of that is the missing prefix. With the prefix put back it saves 6 to 8 B, the same as running it after Lightning CSS. The declaration comparison adds prefixes to both sides, so it cannot show a missing one; the raw output was checked separately.

Vite's default target is Chrome 111 and Safari 16.4 (`ESBUILD_BASELINE_WIDELY_AVAILABLE_TARGET` in the installed source), which is older than today's Baseline minimum. Raising it costs 6 to 7 B here, so leave it alone.

### Is `-webkit-backdrop-filter` still needed?

**Yes, until 2027-03-16.**

- Unprefixed `backdrop-filter` became Baseline *Newly available* on 2024-09-16, when Safari 18 shipped. Its status is still `low`, with no Widely available date (`web-features` 3.51.0, published 2026-12-17; [feature page](https://web-platform-dx.github.io/web-features-explorer/features/backdrop-filter/)).
- A feature becomes Widely available after 30 months ([Baseline definition](https://web-platform-dx.github.io/baseline/)). That gives 2027-03-16.
- The minimum browsers on 2026-12-19 are Chrome and Edge 125, Firefox 127 and Safari 17.5, on desktop and mobile (`baseline-browser-mapping` 2.11.45). See [Chrome 125 or 126](#chrome-125-or-126).
- Safari 9 to 17 support only the prefixed form (`@mdn/browser-compat-data` 8.1.14, published 2026-12-17; [source](https://github.com/mdn/browser-compat-data/blob/main/css/properties/backdrop-filter.json)).

Removing the line saves 8 to 10 B and removes the blur in Safari 17.5 and 17.6. The translucent background would remain. Since the prefix is added by Lightning CSS from the build target, it will disappear by itself once the target is Safari 18 or later.

#### Chrome 125 or 126

The research for [issue 65](https://github.com/isakhauge/nanosplash/issues/65) gives Chrome and Edge 126. The two numbers answer different questions, and **125 is the minimum**. The cutoff, 30 months before 2026-12-19, is 2024-06-19.

- Chrome 126 (2024-06-11) and Edge 126 (2024-06-13) are the *newest releases* before the cutoff. Version 125 came out on 2024-05-14 and 2024-05-17.
- The *oldest versions that support every Widely available feature* are Chrome and Edge 125. No such feature needs 126 in `web-features` 3.51.0. The highest requirement is 125, for example for `round()`, `mod()` and `rem()`.
- The mapping package states this distinction: its minimum versions "are not necessarily the final release before the Widely available cutoff date" ([README](https://github.com/web-platform-dx/baseline-browser-mapping#readme)).
- Firefox 127 (2024-06-11) and Safari 17.5 (2024-05-13) are the same by both methods. Firefox 127 is needed for features such as the Async Clipboard API.

The difference does not affect any result here. A feature that is Widely available works in both versions.

**Related risk, unresolved.** [WebKit bug 297620](https://bugs.webkit.org/show_bug.cgi?id=297620) is open. It reports that a backdrop filter whose value comes from `var()` does not render in Safari 18.6 on macOS 14, although it works in Safari 17.6 and on newer macOS versions. Nanosplash uses `var(--ns-blur)`, so it may be affected today. It could not be tested here.

## Code patterns

Each row is one change, measured against the bundle with whitespace removed and minified by Oxc.

| Pattern | ESM | CJS | IIFE | Raw bytes |
| --- | --- | --- | --- | --- |
| Class names and selectors as literals, not constant objects | -57 | -64 | -60 | -161 |
| `parent.prepend(ns)` instead of `insertBefore` or `append` | -20 | -18 | -20 | -47 |
| `nsDash`, `nsSpin`, … renamed to `nsa`, `nsb`, … | -13 | -13 | -13 | -36 |
| `document` instead of the `doc()` helper | -10 | -10 | -9 | **+4** |
| `--ns-rel-size` renamed to `--ns-r` | -6 | -4 | -7 | -35 |
| `animation-delay` folded into `animation` | -5 | -3 | -5 | -64 |
| Shared `.nst, .nss` rule for repeated declarations | -5 | -4 | -6 | -114 |
| One static HTML string instead of `setAttribute` calls | -4 | -5 | -3 | -41 |
| `[...x]` instead of `Array.from(x)` | -4 | -2 | -4 | -7 |
| SVG path written out 8 times instead of `.repeat(8)` | -4 | -2 | -4 | **+223** |
| `null` and truthy checks instead of `undefined` | -3 | -2 | -4 | -22 |
| `querySelector` instead of `querySelectorAll()[0]` | -1 | 0 | -2 | +3 |

"The code patterns" in the summary table are: literals, `document`, `prepend`, null checks, the written-out path, spread, `querySelector` and the folded `animation-delay`. The renames, the shared rule and the static HTML string were left out. Savings do not add up, because the changes share matches.

The renames are safe for documented behaviour, but keyframe names are global to the page. Keep an `ns` prefix to avoid collisions.

### Why raw bytes mislead

Gzip uses DEFLATE, which replaces a repeated string of 3 to 258 bytes with a reference to an earlier copy up to 32 KB back, then Huffman-codes the result ([RFC 1951](https://www.rfc-editor.org/rfc/rfc1951.txt)). A bundle of 6 KB fits inside that window, so a second copy of any long string is nearly free. What costs bytes is *new* text and every separate break between matches.

The measurements agree:

- Writing the path out adds 223 raw bytes and saves 2 to 4 gzipped bytes.
- Merging two CSS rules removes 114 raw bytes but only 4 to 6 gzipped bytes.

### Golf tricks that do not help

| Trick | ESM | CJS | IIFE | Raw bytes |
| --- | --- | --- | --- | --- |
| Alias `setAttribute` as a string variable | +11 | +12 | +11 | -19 |
| Alias `querySelectorAll` | +11 | +11 | +9 | +11 |
| Alias `forEach` | +10 | +11 | +8 | +7 |
| Alias `classList` | +7 | +9 | +7 | -10 |
| Alias `void 0` | -2 | -2 | -4 | -34 |
| Single quotes everywhere | +2 | +5 | +3 | 0 |
| Double quotes everywhere | -2 | +1 | -1 | 0 |
| Arrow function as the IIFE wrapper | n/a | n/a | -3 | -6 |
| CSS declarations sorted alphabetically | +1 | -4 | -1 | 0 |

### Noise, and a final search

Building the same program 120 times with different letters reserved from the mangler gave 2663 to 2725 B for ESM, with a median of 2673 B. The default naming (2662 B) was better than every one. A change of a few bytes may therefore come from renamed variables and not from the pattern itself. Reserving letters also forces less suitable names, so this range overstates the pure noise.

That sensitivity can be used once the design is final. A random search over the order of declarations within each CSS rule saved a further 21 to 26 B on the combined bundles (Terser: 2418 / 2415 / 2441) with identical computed styles. The result only fits one exact bundle, so it belongs at the very end, if anywhere.

## Reproduce

The scripts are embedded below. From a clean clone of this branch (Node 26.15.0 with zlib 1.2.12, bun 1.4.5; another zlib may shift sizes slightly):

```sh
bun install --frozen-lockfile
bun run build:es && bun run build:cjs && bun run build:iife
for f in es cjs iife; do node -p "require('zlib').gzipSync(require('fs').readFileSync('dist/$f/ns.$f.js'),{level:9}).length"; done

# Minifiers go outside the repository
TOOLS=$(mktemp -d) && (cd "$TOOLS" && echo '{"private":true,"type":"module"}' > package.json &&
  bun add terser@5.51.4 esbuild@0.28.2 @swc/core@1.16.31 lightningcss@1.33.0 csso@5.0.5 clean-css@5.3.3 \
    cssnano@10.2.0 postcss@8.5.35 rolldown@1.5.1 rollup@5.0.4 webpack@5.114.1 \
    web-features@3.51.0 @mdn/browser-compat-data@8.1.14 baseline-browser-mapping@2.11.45)

# Extract the scripts below into ./exp (delete exp/ and out/ afterwards)
mkdir -p exp out && node -e '
for (const m of require("fs").readFileSync("docs/research/build-and-gzip.md","utf8").matchAll(/^~~~~js (exp\/\S+)\n([^]*?)^~~~~$/gm)) require("fs").writeFileSync(m[1], m[2])'

node exp/01-settings.mjs                   # build settings
ln -s "$TOOLS/node_modules/terser" node_modules/terser   # for Vite's own Terser support
node exp/02-minifiers.mjs "$TOOLS"         # JavaScript minifiers
node exp/03-css.mjs "$TOOLS"               # CSS minifiers, sizes
node exp/04-css-semantics.mjs "$TOOLS"     # CSS minifiers, lost declarations
node exp/05-patterns.mjs "$TOOLS"          # code patterns
node exp/06-anomalies.mjs "$TOOLS"         # Terser and SWC variants, noise
node exp/07-shake.mjs "$TOOLS"             # consumer tree-shaking
node exp/08-combined.mjs "$TOOLS"          # combined results, declaration search
node exp/09-chrome.mjs                     # computed styles (macOS Chrome path), after 08
node exp/10-vite-native.mjs                # Terser through Vite
cp exp/12-compat.mjs "$TOOLS/" && (cd "$TOOLS" && node 12-compat.mjs)   # browser data
```

`exp/11-apply.mjs "$TOOLS" <copy>` writes the source patterns into a separate copy of the repository, where `bun run test` can be run.

<details>
<summary>Scripts</summary>

~~~~js exp/lib.mjs
import {build} from 'vite'
import zlib from 'node:zlib'
import path from 'node:path'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..')
export const FORMATS=['es','cjs','iife']
export const gz=s=>zlib.gzipSync(Buffer.from(s),{level:9}).length
export const raw=s=>Buffer.byteLength(s)
process.env.NODE_ENV='production'
// o: {build, output, rolldown, css, edit:{'src/..':fn}, cssPost:fn}
export async function bundle(format,o={}){
  const used=new Set()
  const r=await build({root,configFile:false,logLevel:'error',mode:'production',
    resolve:{alias:{'@':root+'/src'}},
    css:o.css,
    plugins:[{name:'edit',enforce:'pre',transform(code,id){
      const rel=path.relative(root,id.split('?')[0]); const f=o.edit?.[rel]
      if(f){used.add(rel);const n=f(code);if(n===code)throw Error('edit did nothing '+rel);return {code:n,map:null}}}},
      {name:'csspost',enforce:'post',async transform(code,id){
        if(o.cssPost&&id.includes('ns.css?inline')){const m=code.match(/^export default (".*");?\s*$/s);if(!m)throw Error('css shape '+code.slice(0,80));
        return {code:'export default '+JSON.stringify(await o.cssPost(JSON.parse(m[1]))),map:null}}}}],
    build:{write:false,lib:{entry:format==='iife'?'src/iife.ts':'src/composables/ns.ts',name:'ns',formats:[format],fileName:f=>`ns.${f}.js`},
      ...o.build,rolldownOptions:{...o.rolldown,output:{...o.output}}}})
  for(const k of Object.keys(o.edit??{}))if(!used.has(k))throw Error('edit unused '+k)
  const out=[r].flat()[0].output; if(out.length!==1)throw Error('outputs '+out.length)
  let c=out[0].code; if(o.post)c=await o.post(c,format); return c
}
export function smoke(code,format){
  const f=path.join(root,'out',`${process.pid}-${smoke.n=(smoke.n??0)+1}.${format==='es'?'mjs':'cjs'}`)
  fs.writeFileSync(f,code)
  return new Promise(res=>execFile('node',[path.join(root,'exp/smoke.mjs'),f,format],{timeout:20000},(e,so,se)=>{fs.unlinkSync(f);res(e?'FAIL '+(se||e.message).split('\n').filter(l=>/Error|rror:/.test(l))[0]:'ok')}))
}
let active=0;const q=[]
async function limited(fn){while(active>=4)await new Promise(r=>q.push(r));active++;try{return await fn()}finally{active--;q.shift()?.()}}
export async function table(variants,{test=true}={}){
  let base;const jobs=[]
  for(const [name,o] of variants){const codes=[];for(const f of FORMATS)codes.push(await bundle(f,o).catch(e=>e))
    jobs.push({name,codes,t:Promise.all(codes.map((c,i)=>!test?'ok':c instanceof Error?'BUILD '+c.message.slice(0,200):limited(()=>smoke(c,FORMATS[i]))))})}
  const rows=[]
  for(const {name,codes,t} of jobs){const g=codes.map(c=>c instanceof Error?NaN:gz(c)),w=codes.map(c=>c instanceof Error?NaN:raw(c));base??={g,w}
    const tt=await t,ok=tt.every(x=>x==='ok')?'ok':tt.join(' / ')
    console.log(`${name.padEnd(46)} gz ${g.map((x,i)=>`${x} (${x-base.g[i]>0?'+':''}${x-base.g[i]})`.padEnd(13)).join('')} raw ${w.map((x,i)=>x-base.w[i]).join('/')} ${test?ok:''}`)
    rows.push({name,g,w,ok,codes})}
  return rows
}
~~~~

~~~~js exp/smoke.mjs
import {JSDOM} from 'jsdom'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const [,,file,format]=process.argv
for(const animate of [false,true]){
  const dom=new JSDOM('<!doctype html><body><p id=p>x</p><div id=a><i></i></div></body>',{runScripts:'outside-only',pretendToBeVisual:true})
  const w=dom.window,calls=[]
  if(animate)w.Element.prototype.animate=function(f,o){calls.push([this.className,f,o]);let rej;const t=new Promise((r,j)=>{rej=j;setTimeout(r,5)});return{finished:t,cancel(){rej(Error('cancel'))}}}
  let api
  const opts={showDelay:0,minDuration:0}; let make
  if(format==='iife'){w.eval(fs.readFileSync(file,'utf8'));w.dispatchEvent(new w.Event('load'));await new Promise(r=>setTimeout(r,20));api=w.ns}
  else{for(const k of ['window','document','Element'])globalThis[k]=k==='window'?w:w[k]
    const m=format==='es'?await import(pathToFileURL(file)+'?'+animate):createRequire(import.meta.url)(file);make=m.useNs;api=m.useNs()}
  const d=w.document,q=s=>d.querySelectorAll(s),sleep=ms=>new Promise(r=>setTimeout(r,ms))
  assert.equal(api.version,'4.2.2')
  const id=api.show('One');assert.equal(typeof id,'number')
  const s=q('[role=status]');assert.equal(s.length,1);assert.equal(s[0].textContent.trim(),'One')
  assert.equal(s[0].getAttribute('aria-live'),'polite');assert.equal(d.body.getAttribute('aria-busy'),'true')
  assert.equal(d.body.firstElementChild,s[0]);assert.ok(s[0].querySelector('svg[aria-hidden=true] path'))
  const css=d.querySelector('style').textContent;assert.ok(css.includes('--ns-color')&&css.includes('keyframes'))
  const sheet=d.querySelector('style').sheet;assert.ok(sheet.cssRules.length>5)
  assert.equal(api.show('Two'),id);api.show('Three');await sleep(60);assert.equal(s[0].textContent.trim(),'Three')
  if(animate){assert.ok(calls.length>=4);assert.equal(calls[0][2].duration,300);assert.equal(calls[0][2].fill,'forwards')}
  const id2=api.show('In','#a');assert.notEqual(id2,id);assert.equal(q('[role=status]').length,2)
  assert.equal(api.show('x','#none'),null)
  api.hide(id);await sleep(40);assert.equal(q('[role=status]').length,1);assert.equal(d.body.hasAttribute('aria-busy'),false)
  api.show();api.hide('*');await sleep(40);assert.equal(q('[role=status]').length,0)
  api.show('r');api.hide();api.show('again');await sleep(40);assert.equal(q('[role=status]').length,animate?1:1);api.hide();await sleep(40)
  assert.equal(JSON.stringify(await api.show([['A',async()=>1],['B',()=>2]])),'[1,2]');assert.equal(await api.show(['C',()=>3]),3)
  await assert.rejects(api.show(['bad',async()=>{throw Error('boom')}]),/boom/);await sleep(40);assert.equal(q('[role=status]').length,0)
  if(make){const t=make({showDelay:1000});t.show('l');t.hide();assert.equal(q('[role=status]').length,0)
    const m=make({minDuration:80});m.show('m');m.hide();assert.equal(q('[role=status]').length,1);await sleep(150);assert.equal(q('[role=status]').length,0)}
  dom.window.close()
}
~~~~

~~~~js exp/01-settings.mjs
import {table} from './lib.mjs'
const P={include:/^ns[A-Z]/}
const ws={compress:true,mangle:true,codegen:true}
const cssT=['chrome125','edge125','firefox127','safari17.5','ios17.5']
const r=await table([
 ['baseline',{}],
 ['output.minify=true',{output:{minify:true}}],
 ['+annotations off',{output:{minify:true,comments:false}}],
 ['+mangleProps ^ns[A-Z]',{output:{minify:{...ws,mangleProps:P}}}],
 ['+maxIterations 10',{output:{minify:{...ws,compress:{maxIterations:10}}}}],
 ['+compress.treeshake no read/write effects',{output:{minify:{...ws,compress:{treeshake:{propertyReadSideEffects:false,propertyWriteSideEffects:false,unknownGlobalSideEffects:false}}}}}],
 ['+rolldown treeshake no read effects',{output:{minify:true},rolldown:{treeshake:{propertyReadSideEffects:false,unknownGlobalSideEffects:false,moduleSideEffects:false}}}],
 ['+target esnext',{output:{minify:true},build:{target:'esnext'}}],
 ['+target BWA 2026-12-19',{output:{minify:true},build:{target:cssT}}],
 ['+target BWA js, mangleProps',{output:{minify:{...ws,mangleProps:P}},build:{target:cssT}}],
 ['+cssMinify esbuild-less: off',{output:{minify:true},build:{cssMinify:false}}],
 ['+strict off',{output:{minify:true,strict:false}}],
 ['+esModule off',{output:{minify:true,esModule:false}}],
 ['+no externalLiveBindings',{output:{minify:true,externalLiveBindings:false}}],
])
import fs from 'node:fs'
fs.writeFileSync('out/base-es.js',r[1].codes[0]);fs.writeFileSync('out/base-cjs.js',r[0].codes[1]);fs.writeFileSync('out/base-iife.js',r[0].codes[2]);fs.writeFileSync('out/props-iife.js',r[3].codes[2])
~~~~

~~~~js exp/02-minifiers.mjs
import {createRequire} from 'node:module'
import {table,bundle,FORMATS,gz} from './lib.mjs'
const r=createRequire(process.argv[2]+'/x.js')
const terser=r('terser'),esb=r('esbuild'),swc=r('@swc/core')
const un={output:{minify:false},build:{minify:false,cssMinify:'lightningcss'}}
const full={output:{minify:true}}
const T=o=>async(c,f)=>(await terser.minify(c,{module:f==='es',toplevel:f!=='iife',ecma:2020,...o})).code
const E=o=>async(c,f)=>(await esb.transform(c,{minify:true,target:'es2022',format:f==='es'?'esm':f,legalComments:'none',...o})).code.trim()
const W=o=>async(c,f)=>(await swc.minify(c,{module:f==='es',compress:{ecma:2020,passes:3},mangle:{toplevel:f!=='iife'},ecma:2020,...o})).code
const re=/^ns[A-Z]/, c3={passes:3,ecma:2020}
const uns={...c3,unsafe:true,unsafe_arrows:true,unsafe_methods:true,unsafe_undefined:true,unsafe_comps:true,unsafe_math:true,unsafe_proto:true,unsafe_symbols:true}
await table([
 ['oxc full (reference)',full],
 ['terser 1 pass',{...un,post:T({})}],
 ['terser 3 passes',{...un,post:T({compress:c3})}],
 ['terser 10 passes',{...un,post:T({compress:{...c3,passes:10}})}],
 ['terser 3 + unsafe',{...un,post:T({compress:uns})}],
 ['terser 3 + pure_getters',{...un,post:T({compress:{...c3,pure_getters:true}})}],
 ['terser 3 + booleans_as_integers',{...un,post:T({compress:{...c3,booleans_as_integers:true}})}],
 ['terser 3 + props',{...un,post:T({compress:c3,mangle:{properties:{regex:re}}})}],
 ['terser 3 + unsafe + props',{...un,post:T({compress:{...uns,pure_getters:true},mangle:{properties:{regex:re}}})}],
 ['oxc then terser 3',{...full,post:T({compress:c3})}],
 ['oxc then terser 3 + props',{...full,post:T({compress:c3,mangle:{properties:{regex:re}}})}],
 ['esbuild',{...un,post:E({})}],
 ['esbuild + props',{...un,post:E({mangleProps:re})}],
 ['swc 3 passes',{...un,post:W({})}],
 ['swc 3 + props',{...un,post:W({mangle:{props:{regex:'^ns[A-Z]'}}})}],
 ['oxc + props',{output:{minify:{compress:true,mangle:true,codegen:true,mangleProps:{include:re}}}}],
])
~~~~

~~~~js exp/03-css.mjs
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {table} from './lib.mjs'
const r=createRequire(process.argv[2]+'/x.js')
const L=r('lightningcss'),esb=r('esbuild'),csso=r('csso'),Clean=r('clean-css'),postcss=r('postcss'),cssnano=r('cssnano')
const mk=f=>({output:{minify:true},build:{cssMinify:false},cssPost:f})
const V=(a,b)=>a<<16|b<<8
const lc=t=>c=>Buffer.from(L.transform({filename:'a.css',code:Buffer.from(c),minify:true,targets:t}).code).toString()
const old={chrome:V(111,0),firefox:V(114,0),safari:V(16,4),ios_saf:V(16,4)},now={chrome:V(125,0),edge:V(125,0),firefox:V(127,0),safari:V(17,5),ios_saf:V(17,5)}
const tidy=c=>c.replace(/\/\*[^]*?\*\//g,'')
const full={output:{minify:true}}
await table([
 ['vite lightningcss (reference)',full],
 ['lightningcss targets 111/16.4',mk(lc(old))],
 ['lightningcss targets 2026-12-19',mk(lc(now))],
 ['lightningcss no targets (no prefix, nesting kept)',mk(lc(undefined))],
 ['vite css, -webkit- line removed',{...full,cssPost:c=>c.replace('-webkit-backdrop-filter:var(--ns-blur);','')}],
 ['esbuild css target 2026',mk(async c=>(await esb.transform(c,{loader:'css',minify:true,target:['chrome125','safari17.5','firefox127']})).code.trim())],
 ['csso',mk(c=>csso.minify(c).css)],
 ['clean-css level 2',mk(c=>new Clean({level:2}).minify(c).styles)],
 ['cssnano default',mk(async c=>(await postcss([cssnano()]).process(c,{from:undefined})).css)],
 ['cssnano default, prefix restored',mk(async c=>{const o=(await postcss([cssnano()]).process(c,{from:undefined})).css,n=o.replace('backdrop-filter:var(--ns-blur)','-webkit-backdrop-filter:var(--ns-blur);backdrop-filter:var(--ns-blur)');if(n===o)throw Error('prefix');return n})],
 ['lightningcss then csso',{...full,cssPost:c=>csso.minify(c).css}],
 ['lightningcss then cssnano',{...full,cssPost:async c=>(await postcss([cssnano()]).process(c,{from:undefined})).css}],
 ['lightningcss then clean-css 1',{...full,cssPost:c=>new Clean({level:1}).minify(c).styles}],
])
~~~~

~~~~js exp/04-css-semantics.mjs
// Canonicalise every minified stylesheet with Lightning CSS and list declarations lost or added.
import {createRequire} from 'node:module'
import fs from 'node:fs'
const r=createRequire(process.argv[2]+'/x.js')
const L=r('lightningcss'),csso=r('csso'),Clean=r('clean-css'),postcss=r('postcss'),cssnano=r('cssnano'),esb=r('esbuild')
const V=(a,b)=>a<<16|b<<8,targets={chrome:V(111,0),firefox:V(114,0),safari:V(16,4)}
const lc=c=>Buffer.from(L.transform({filename:'a',code:Buffer.from(c),minify:true,targets}).code).toString()
const src=fs.readFileSync('src/style/ns.css','utf8'),ref=lc(src)
const flat=c=>{const s=[];postcss.parse(lc(c)).walkDecls(d=>{let p=[],n=d.parent;while(n&&n.type!=='root'){p.unshift(n.selector??`@${n.name} ${n.params}`);n=n.parent}for(const x of p.at(-1).split(','))s.push([...p.slice(0,-1),x].join(' > ')+' { '+d.prop+':'+d.value+' }')});return new Set(s)}
const R=flat(ref)
for(const [n,c] of [['csso',csso.minify(src).css],['clean-css 2',new Clean({level:2}).minify(src).styles],['cssnano',(await postcss([cssnano()]).process(src,{from:undefined})).css],['esbuild',(await esb.transform(src,{loader:'css',minify:true,target:['chrome125','safari17.5','firefox127']})).code],['lightning>csso',csso.minify(ref).css],['lightning>cssnano',(await postcss([cssnano()]).process(ref,{from:undefined})).css],['lightning>clean1',new Clean({level:1}).minify(ref).styles]]){
  let F;try{F=flat(c)}catch(e){console.log(n,'INVALID',e.message);continue}
  const lost=[...R].filter(x=>!F.has(x)),add=[...F].filter(x=>!R.has(x));console.log(`\n${n}: lost ${lost.length}, added ${add.length}, prefix in raw output ${c.includes('-webkit-backdrop-filter')}`);console.log(lost.slice(0,6).map(x=>' - '+x).join('\n'));console.log(add.slice(0,6).map(x=>' + '+x).join('\n'))
}
~~~~

~~~~js exp/05-patterns.mjs
import {createRequire} from 'node:module'
import {table,gz,raw} from './lib.mjs'
const r=createRequire(process.argv[2]+'/x.js'),postcss=r('postcss')
const N='src/composables/ns.ts',D='src/utils/dom-utils.ts',C='src/style/ns.css'
const chain=(...f)=>x=>f.reduce((a,g)=>g(a),x)
const sub=(a,b)=>x=>{if(!(typeof a==='string'?x.includes(a):a.test(x)))throw Error('no match '+a);if(a.lastIndex)a.lastIndex=0;return x.replace(a,typeof b==='string'?()=>b:b)}
const full={output:{minify:true}}
const e=edit=>({...full,edit}), p=post=>({...full,post}), c=cssPost=>({...full,cssPost})
export const literals=x=>x.replace(/ClassNames\.(\w+)/g,(_,k)=>`'${{ns:'ns',nsHost:'nsh',nsText:'nst',nsSpinner:'nss'}[k]}'`).replace(/Selectors\.(\w+)/g,(_,k)=>`'.${{ns:'ns',nsHost:'nsh',nsText:'nst',nsSpinner:'nss'}[k]}'`).replace(/import \{ ClassNames.*\n/,'').replace(/import \{ '.*\n/,'')
export const docN=chain(sub(/\bdoc\(\)/g,'document')), docD=x=>x.replace(/doc\(\)/g,'document')
export const first=sub(/all\(scope, selector\)\[0\] \?\? null/,'scope.querySelector(selector)')
export const arr=sub('Array.from(x)','[...(x as any)]')
const lap='a20 20 0 0 1-40 0a20 20 0 0 1 40 0'
export const lapOut=sub('${lap.repeat(8)}',lap.repeat(8))
export const markup=sub(/const svg = parseHtml\([^]*?node\.setAttribute\('aria-live', 'polite'\)/,`const node = parseHtml(\`<div class=ns role=status aria-live=polite><div class=nss><svg viewBox="0 0 50 50" aria-hidden=true>\${arc}</svg></div><div class=nst></div></div>\`) as INSElement`)
export const falsy=chain(sub('ns.nsHideTimer !== undefined || ns.nsExit !== undefined','!!(ns.nsHideTimer || ns.nsExit)'),sub(/ns\.(nsHideTimer|nsExit) = undefined/g,(_,k)=>`ns.${k} = null as any`))
export const prepend=sub(/const child = parent\.firstElementChild[^]*?parent\.append\(ns\)\n    \}/,'parent.prepend(ns)')
const at=(code,f,s)=>f==='iife'?code.replace('(function(){','(function(){'+s):f==='cjs'?code.replace('Object.def',s+'Object.def'):s+code
const alias=name=>(code,f)=>at(code.replaceAll('?.'+name+'(',()=>'?.[$](').replaceAll('.'+name+'(',()=>'[$]('),f,'var $="'+name+'";')
// Re-quote template literals that contain no substitution, quote, backslash or newline.
const requote=q=>code=>{let out='',i=0;const lit=()=>{let j=i+1,t='',sub=false;while(code[j]!=='`'){if(code[j]==='\\'){t+=code[j]+code[j+1];j+=2}else if(code[j]==='$'&&code[j+1]==='{'){sub=true;t+='${';i=j+2;t+=expr('}');j=i;t+='}';j++}else t+=code[j++]}i=j+1;return sub||/["'\\\n]/.test(t)?'`'+t+'`':q+t+q}
 const expr=end=>{let t='',d=0;while(i<code.length){const c=code[i];if(c==='`'){t+=lit();continue}if(c==='{')d++;if(c==='}'){if(end&&d===0)return t;d--}t+=c;i++}return t};return expr()}
const dq=requote('"'),sq=requote("'")
export const sortDecl=css=>{const root=postcss.parse(css);root.walkRules(u=>{if(u.parent.name==='keyframes'||u.nodes.some(n=>n.type!=='decl'))return;u.nodes.sort((a,b)=>a.prop<b.prop?-1:a.prop>b.prop?1:0);u.nodes.forEach(n=>n.raws.before='')});return root.toString()}
export const short=css=>{let n=0;css=css.replace(/animation:([^;}]*?)(;|\})animation-delay:var\(--ns-show-delay\)/g,(_,a)=>{n++;return `animation:${a} var(--ns-show-delay)`});if(!n)throw Error('short');return css}
const group=css=>{const o=css;css=css.replace('.nst{','.nst,.nss{filter:drop-shadow(0 0 .07rem var(--ns-shadow-color));animation:.5s backwards nsAscend;animation-delay:var(--ns-show-delay)}.nst{').replace(/(\.nst\{color[^}]*?)filter:[^;]*;animation:[^;]*;animation-delay:[^;]*;/,'$1').replace(/(\.nss\{width[^}]*?)animation:[^;]*;animation-delay:[^;]*;filter:[^;]*;/,'$1');if(css===o)throw Error('group');return css}
if(process.argv[1].endsWith('05-patterns.mjs')) await table([
 ['reference: oxc, whitespace removed',full],
 ['class names as literals',e({[N]:literals})],
 ['document instead of doc()',e({[N]:docN,[D]:docD})],
 ['querySelector instead of all()[0]',e({[D]:first})],
 ['spread instead of Array.from',e({[D]:arr})],
 ['prepend() instead of insertBefore',e({[N]:prepend})],
 ['static markup instead of setAttribute',e({[N]:markup})],
 ['falsy checks instead of undefined',e({[N]:falsy})],
 ['lap path written out 8 times',e({[N]:lapOut})],
 ['alias setAttribute',p(alias('setAttribute'))],
 ['alias querySelectorAll',p(alias('querySelectorAll'))],
 ['alias forEach',p(alias('forEach'))],
 ['alias classList',p((x,f)=>at(x.replaceAll('.classList',()=>'[$]'),f,'var $="classList";'))],
 ['alias void 0',p((x,f)=>at(x.replaceAll('void 0',()=>'$'),f,'var $;'))],
 ['double quotes',p(dq)],['single quotes',p(sq)],
 ['IIFE arrow wrapper',p((x,f)=>f==='iife'?x.replace('(function(){','(()=>{'):x)],
 ['drop trailing semicolon',p(x=>x.replace(/;\s*$/,''))],
 ['CJS: no Symbol.toStringTag',{output:{minify:true,generatedCode:{symbols:false}}}],
 ['CSS declarations sorted',c(sortDecl)],
 ['CSS delay folded into animation',c(short)],
 ['CSS shared .nst,.nss rule',c(group)],
 ['CSS --ns-rel-size to --ns-r',c(x=>x.replaceAll('--ns-rel-size','--ns-r'))],
 ['CSS keyframes nsDash.. to nsa..nsd',c(x=>x.replaceAll('nsDash','nsa').replaceAll('nsSpin','nsb').replaceAll('nsFade','nsc').replaceAll('nsAscend','nsd'))],
])
~~~~

~~~~js exp/06-anomalies.mjs
import {createRequire} from 'node:module'
import {table,bundle,gz,FORMATS} from './lib.mjs'
const r=createRequire(process.argv[2]+'/x.js'),terser=r('terser'),swc=r('@swc/core')
const un={output:{minify:false},build:{minify:false,cssMinify:'lightningcss'}}
const T=o=>async(c,f)=>(await terser.minify(c,{module:f==='es',toplevel:f!=='iife',ecma:2020,...o})).code
const c3={passes:3,ecma:2020}
const W=(o,top)=>async(c,f)=>(await swc.minify(c,{module:f==='es'||(top&&f==='cjs'),compress:{ecma:2020,passes:3,...o},mangle:{toplevel:f!=='iife'},ecma:2020})).code
await table([
 ['terser 3',{...un,post:T({compress:c3})}],
 ['terser 3 toplevel iife',{...un,post:T({compress:c3,toplevel:true})}],
 ['terser 3 reduce_funcs off',{...un,post:T({compress:{...c3,reduce_funcs:false}})}],
 ['terser 3 inline 1',{...un,post:T({compress:{...c3,inline:1}})}],
 ['terser 3 inline 0',{...un,post:T({compress:{...c3,inline:0}})}],
 ['terser 3 hoist_props off',{...un,post:T({compress:{...c3,hoist_props:false}})}],
 ['terser 3 sequences off',{...un,post:T({compress:{...c3,sequences:false}})}],
 ['terser 3 inline1 hoist_props off',{...un,post:T({compress:{...c3,inline:1,hoist_props:false}})}],
 ['swc',{...un,post:W({})}],
 ['swc module on cjs',{...un,post:W({},true)}],
 ['swc toplevel compress',{...un,post:W({toplevel:true})}],
 ['swc toplevel + inline 1',{...un,post:W({toplevel:true,inline:1})}],
 ['vite build.minify terser',{build:{minify:'terser',terserOptions:{compress:c3}}}],
 ['vite terser + props',{build:{minify:'terser',terserOptions:{compress:c3,mangle:{properties:{regex:/^ns[A-Z]/}}}}}],
 ['oxc reads only',{output:{minify:{compress:{treeshake:{propertyReadSideEffects:false,unknownGlobalSideEffects:false}},mangle:true,codegen:true}}}],
])
// Noise: same program, different letters
const letters='abcdefghijklmnopqrstuvwxyz';const sizes={es:[],cjs:[],iife:[]}
for(let i=0;i<120;i++){const res=[...letters].filter((_,j)=>((i*2654435761>>>(j%24))&3)===0).concat(letters[i%26])
 for(const f of FORMATS)sizes[f].push(gz(await bundle(f,{output:{minify:{compress:true,codegen:true,mangle:{reserved:res}}}})))}
for(const f of FORMATS){const s=sizes[f].sort((a,b)=>a-b);console.log('noise',f,'min',s[0],'median',s[60],'max',s.at(-1))}
~~~~

~~~~js exp/07-shake.mjs
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {bundle,raw} from './lib.mjs'
const r=createRequire(process.argv[2]+'/x.js'),esb=r('esbuild'),{rolldown}=await import(path.join(process.argv[2],'node_modules/rolldown/dist/index.mjs')),{rollup}=r('rollup'),webpack=r('webpack')
const dir=path.resolve(process.argv[2],'../shake');fs.rmSync(dir,{recursive:true,force:true})
const ws=await bundle('es',{output:{minify:true}}),base=await bundle('es'),props=await bundle('es',{output:{minify:{compress:true,mangle:true,codegen:true,mangleProps:{include:/^ns[A-Z]/}}}})
console.log('annotations in shipped ESM:',(base.match(/[@#]__\w+__/g)??[]).length)
for(const [n,code] of [['current',base],['whitespace removed',ws],['+props',props]])for(const se of [undefined,false]){
 const d=path.join(dir,n.replace(/\W/g,'')+(se===false?'-se':''));fs.mkdirSync(d+'/node_modules/nanosplash',{recursive:true})
 fs.writeFileSync(d+'/node_modules/nanosplash/package.json',JSON.stringify({name:'nanosplash',type:'module',main:'./i.js',sideEffects:se}));fs.writeFileSync(d+'/node_modules/nanosplash/i.js',code)
 fs.writeFileSync(d+'/in.js','import {useNs} from "nanosplash";console.log(1)');fs.writeFileSync(d+'/used.js','import {useNs} from "nanosplash";console.log(useNs())')
 const out=[]
 for(const f of ['in.js','used.js']){
  const inp=d+'/'+f
  out.push('esbuild '+raw((await esb.build({entryPoints:[inp],bundle:true,write:false,minify:true,format:'esm'})).outputFiles[0].text))
  out.push('rolldown '+raw((await (await rolldown({input:inp})).generate({minify:true})).output[0].code))
  out.push('rollup '+raw((await (await rollup({input:inp,plugins:[{name:'r',resolveId:s=>s==='nanosplash'?{id:d+'/node_modules/nanosplash/i.js',moduleSideEffects:se??true}:null}]})).generate({})).output[0].code))
  await new Promise((res,rej)=>webpack({mode:'production',entry:inp,context:d,output:{path:d+'/wp',filename:f}},(e,s)=>e||s.hasErrors()?rej(e??s.toString()):res()));out.push('webpack '+fs.statSync(d+'/wp/'+f).size)
 }
 console.log(n,'sideEffects',se,'| unused:',out.slice(0,4).join(', '),'| used:',out.slice(4).join(', '))
}
~~~~

~~~~js exp/08-combined.mjs
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {table,gz,smoke,FORMATS} from './lib.mjs'
import * as P from './05-patterns.mjs'
const r=createRequire(process.argv[2]+'/x.js'),terser=r('terser'),swc=r('@swc/core'),csso=r('csso')
const re=/^ns[A-Z]/,chain=(...f)=>x=>f.reduce((a,g)=>g(a),x)
const edit={'src/composables/ns.ts':chain(P.literals,P.docN,P.prepend,P.falsy,P.lapOut),'src/utils/dom-utils.ts':chain(P.docD,P.arr,P.first)}
const cssPost=P.short
const gc={generatedCode:{symbols:false}}
const oxc=props=>({output:{...gc,minify:{compress:true,mangle:true,codegen:true,...(props&&{mangleProps:{include:re}})}}})
const un={output:{minify:false,...gc},build:{minify:false,cssMinify:'lightningcss'}}
const T=props=>async(c,f)=>(await terser.minify(c,{module:f==='es',toplevel:true,ecma:2020,compress:{passes:3,ecma:2020,inline:1},mangle:props?{properties:{regex:re}}:true})).code
const W=props=>async(c,f)=>(await swc.minify(c,{module:f!=='iife',compress:{ecma:2020,passes:3},mangle:props?{props:{regex:'^ns[A-Z]'}}:true,ecma:2020})).code
const rows=await table([
 ['baseline 4.2.2',{}],
 ['settings: oxc',oxc(0)],['settings: oxc+props',oxc(1)],
 ['settings: terser',{...un,post:T(0)}],['settings: terser+props',{...un,post:T(1)}],
 ['settings: swc',{...un,post:W(0)}],['settings: swc+props',{...un,post:W(1)}],
 ['+patterns: oxc',{...oxc(0),edit,cssPost}],['+patterns: oxc+props',{...oxc(1),edit,cssPost}],
 ['+patterns: terser',{...un,edit,cssPost,post:T(0)}],['+patterns: terser+props',{...un,edit,cssPost,post:T(1)}],
 ['+patterns: swc',{...un,edit,cssPost,post:W(0)}],['+patterns: swc+props',{...un,edit,cssPost,post:W(1)}],
])
for(const x of rows)fs.writeFileSync('out/iife-'+x.name.replace(/\W+/g,'_')+'.js',x.codes[2])
const ctl=(await table([['control: csso on raw css',{output:{minify:true},build:{cssMinify:false},cssPost:c=>csso.minify(c).css}]]))[0];fs.writeFileSync('out/iife-control_csso.js',ctl.codes[2])
// Declaration-order search on the best oxc+props and terser+props bundles (order within one rule; shorthands stay before longhands)
let seed=1;const rnd=n=>(seed=(seed*48271)%2147483647)%n
for(const name of ['+patterns: oxc+props','+patterns: terser+props']){const row=rows.find(x=>x.name===name);const res=[];
 for(let k=0;k<3;k++){let code=row.codes[k];const start=gz(code);const rule=/(\.(?:ns|nsh|nst|nss)(?::before|>svg| \.path)?)\{([^{}]+)\}/g
  let best=start;for(let n=0;n<4000;n++){const m=[...code.matchAll(rule)].filter(m=>m[2].includes(';'));const x=m[rnd(m.length)],d=x[2].split(';');const a=rnd(d.length),b=rnd(d.length);[d[a],d[b]]=[d[b],d[a]]
   const pos=p=>d.findIndex(q=>q.startsWith(p+':'));if(pos('animation-delay')>=0&&pos('animation-delay')<pos('animation'))continue
   const c=code.slice(0,x.index)+x[1]+'{'+d.join(';')+'}'+code.slice(x.index+x[0].length),g=gz(c);if(g<=best){best=g;code=c}}
  res.push(`${FORMATS[k]} ${start}->${best} ${await smoke(code,FORMATS[k])}`);if(k===2)fs.writeFileSync('out/iife-search_'+(name.includes('oxc')?'oxc':'terser')+'.js',code)}
 console.log('declaration-order search',name,res.join(', '))}
~~~~

~~~~js exp/09-chrome.mjs
// Computed styles of the splash in real Chrome, every variant against the baseline.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process'
const bin='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const probe=`addEventListener('load',()=>setTimeout(()=>{const out={};for(const dark of [0,1]){if(dark)document.documentElement.dataset.theme='dark';ns.show('Hello');ns.show('In','#a');
document.querySelectorAll('body,#a,[role=status],[role=status] *').forEach((e,i)=>{for(const p of ['','::before']){const c=getComputedStyle(e,p||null);for(const k of c)if(!k.startsWith('--'))out[dark+'|'+i+e.localName+p+'|'+k]=c.getPropertyValue(k)}})}
const b=document.createElement('pre');b.textContent='@@'+JSON.stringify({out,frames:[...document.querySelector('style#ns').sheet.cssRules].filter(r=>r.type===7).map(r=>r.cssText)})+'@@';document.body.replaceChildren(b)},0))`
const run=f=>new Promise((res,rej)=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'ns-'));const h=d+'/p.html';fs.writeFileSync(h,`<!doctype html><body><div id=a style="width:300px;height:100px">x</div><script>${fs.readFileSync(f,'utf8').replaceAll('</script','<\\/script')}</script><script>${probe}</script>`)
 const p=spawn(bin,['--headless=new','--no-first-run','--user-data-dir='+d+'/u','--virtual-time-budget=100','--dump-dom','file://'+h]);let s='';const t=setTimeout(()=>{p.kill();rej(Error('timeout '+f))},40000)
 p.stdout.on('data',x=>{s+=x;const m=s.match(/@@(\{[^]*\})@@/);if(m){clearTimeout(t);p.kill();const ta=document=>m[1].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');res(JSON.parse(ta()))}})})
const files=fs.readdirSync('out').filter(f=>f.startsWith('iife-')).sort();const base=await run('out/iife-baseline_4_2_2.js');console.log('properties compared',Object.keys(base.out).length)
for(const f of files){const v=await run('out/'+f).catch(e=>({err:e.message}));if(v.err){console.log(f,v.err);continue}
 const diff=Object.keys(base.out).filter(k=>base.out[k]!==v.out[k]);console.log(f,'differences',diff.length,'keyframes same',JSON.stringify(base.frames)===JSON.stringify(v.frames),diff.slice(0,3).map(k=>`${k}: ${base.out[k]} / ${v.out[k]}`).join('; '))}
~~~~

~~~~js exp/10-vite-native.mjs
import {createRequire} from 'node:module'
import {table,bundle} from './lib.mjs'
const re=/^ns[A-Z]/,c={passes:3,inline:1,ecma:2020},gc={generatedCode:{symbols:false}}
await table([
 ['baseline',{}],
 ['vite terser passes3 inline1 toplevel',{output:gc,build:{minify:'terser',terserOptions:{toplevel:true,compress:c}}}],
 ['same + props',{output:gc,build:{minify:'terser',terserOptions:{toplevel:true,compress:c,mangle:{properties:{regex:re}}}}}],
])
const css=x=>x.match(/<style id="ns">([^]*?)<\/style>/)[1]
const a=css(await bundle('es',{output:{minify:true}})),b=css(await bundle('es',{output:{minify:true},build:{target:['chrome125','edge125','firefox127','safari17.5','ios17.5']}}))
const A=a.split(/(?<=[;{}])/),B=b.split(/(?<=[;{}])/);console.log('target diff, only default:',A.filter(x=>!B.includes(x)),'only 2026:',B.filter(x=>!A.includes(x)),'prefix kept:',b.includes('-webkit-backdrop-filter'))
~~~~

~~~~js exp/11-apply.mjs
import fs from 'node:fs'
import * as P from './05-patterns.mjs'
const t=process.argv[3]+'/src/',ap=(f,...g)=>fs.writeFileSync(t+f,g.reduce((a,h)=>h(a),fs.readFileSync(t+f,'utf8')))
ap('composables/ns.ts',P.literals,P.docN,P.prepend,P.falsy,P.lapOut);ap('utils/dom-utils.ts',P.docD,P.arr,P.first)
~~~~

~~~~js exp/12-compat.mjs
import {features,browsers} from 'web-features'
import {createRequire} from 'node:module'
const r=createRequire(process.cwd()+'/x.js')
const bcd=r('@mdn/browser-compat-data')
console.log('bcd',bcd.__meta)
console.log('backdrop-filter',JSON.stringify(features['backdrop-filter']?.status))
console.log('BCD',JSON.stringify(bcd.css.properties['backdrop-filter'].__compat.support,null,0))
for (const [b,v] of [['safari','17.6'],['safari','18'],['safari_ios','18'],['chrome','76'],['firefox','103']]) console.log(b,v,bcd.browsers[b].releases[v]?.release_date)
for (const f of ['nesting','web-animations','where','is','inset','dialog','nullish-coalescing','individual-transforms','starting-style','transition-behavior','popover','light-dark','registered-custom-properties','linear-easing','replacechildren','has','mask-image','relative-color','color-mix','conic-gradients','masks','viewport-unit-variants','discrete-transitions','css-module-scripts','constructed-stylesheets','adopted-stylesheets','allow-discrete']) if(features[f]) console.log(f,features[f].status?.baseline,features[f].status?.baseline_low_date,features[f].status?.baseline_high_date)
const {getCompatibleVersions}=await import('baseline-browser-mapping')
console.log(JSON.stringify(getCompatibleVersions({widelyAvailableOnDate:'2026-12-19'})))
~~~~

</details>
