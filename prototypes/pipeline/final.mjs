// PROTOTYPE. The shortened source, and a readable stylesheet that only loses its whitespace.
import { base } from './lib.mjs'
import { steps } from './golf.mjs'
let v = base
for (const n of ['array test', 'svg by tag', 'drop without host variable', 'label by tag']) v = steps[n](v)
const swap = (s, a, b) => { if (!s.includes(a)) throw Error('missing ' + a); return s.replaceAll(a, () => b) }
// The IIFE has no timing code, so it must not read the clock either
export const js = swap(v.js, 'const now = performance.now()', 'const now = TIMING && performance.now()')
export const strip = (css) => css.replace(/\/\*[^]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,>]) ?/g, '$1').replace(/: /g, ':').replace(/;}/g, '}').trim()
const shadow = 'var(--ns-shadow-color, light-dark(#00000040, #ffffff59))'
export const readable = (still) => `
:where(:has(> .ns)) { position: relative; }
/* The overlay, its content and the theme defaults */
.ns {
  position: absolute;
  inset: 0;
  z-index: var(--ns-z-index, 9999999999);
  display: flex;
  place-content: center;
  place-items: center;
  gap: .9em;
  background: var(--ns-bg, light-dark(#ffffffe6, #09090bd9));
  -webkit-backdrop-filter: var(--ns-blur, blur(5px));
  backdrop-filter: var(--ns-blur, blur(5px));
  border-radius: inherit;
  color: var(--ns-color, light-dark(#2f4f4f, #fafafa));
  font: var(--ns-weight, 400) var(--ns-size, 20px) var(--ns-font, Inter, Helvetica, Arial), sans-serif;
  text-shadow: 0 0 .07rem ${shadow};
  color-scheme: light dark;
}
:root[data-theme=light] .ns { color-scheme: light; }
:root[data-theme=dark] .ns { color-scheme: dark; }
body > .ns { position: fixed; }
.ns div {
  max-width: min(40rem, 80% - .9em);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ns div:empty { display: none; }
${still ? `@keyframes ns { to { stroke-dashoffset: -44; } }
@keyframes nsg { 50% { stroke-dasharray: 16 6; } }` : `@keyframes ns { 50% { stroke-dasharray: 16 6; } to { stroke-dashoffset: -44; } }`}
.ns svg {
  width: .9em;
  filter: drop-shadow(0 0 .07rem ${shadow});
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-dasharray: 1 21;
  animation: ns 2s linear infinite${still ? ', nsg 2s linear infinite' : ''};
}
@media (prefers-reduced-motion:reduce) {
  .ns svg { ${still ? 'animation: ns 12s linear infinite; stroke-dasharray: 16 6;' : 'animation-duration: 12s;'} }
}`
