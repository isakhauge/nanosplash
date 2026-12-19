// PROTOTYPE. The stylesheet as a list of independent choices, so each can be measured.
// `standIn` is the stylesheet from prototypes/state-model, for comparison.
export const base = {
  fallbacks: false, // defaults as var() fallbacks instead of :where(:root)
  em: false, // size the spinner and gap in em of --ns-size
  lightDark: false, // light-dark() with color-scheme on .ns (needs fallbacks)
  anyTheme: false, // [data-theme] on any ancestor, not only the root element
  tags: false, // short tag selectors instead of .nss and .nst
  place: false, // place-content/place-items shorthands
  nested: false, // CSS nesting for the fullscreen rules
  oneShadow: false, // the same shadow size for text and spinner
  oneCap: false, // one label width limit for containers and fullscreen
  emptyGap: false, // give the label a margin instead of hiding an empty one
  noShadow: false, noBlur: false, noPrefix: false, noDark: false, noEllipsis: false, noReduced: false, // price tags only
}
const L = { color: 'DarkSlateGray', bg: '#ffffffe6', 'shadow-color': '#00000040' }
const D = { color: '#fafafa', bg: '#09090bd9', 'shadow-color': '#ffffff59' }
const plain = { size: '20px', font: '"Inter","Helvetica","Arial"', weight: '400', 'z-index': '9999999999', blur: 'blur(5px)' }
export const css = (o) => {
  const ld = o.lightDark && !o.noDark
  const used = (n) => !(o.noShadow && n === 'shadow-color') && !(o.noBlur && n === 'blur')
  const v = (n) => {
    if (!o.fallbacks) return `var(--ns-${n})`
    const d = n in L ? (ld ? `light-dark(${L[n]},${D[n]})` : L[n]) : n === 'font' ? 'Inter,Helvetica,Arial' : plain[n]
    return `var(--ns-${n},${d})`
  }
  const decl = (m) => Object.entries(m).filter(([n]) => used(n)).map(([n, x]) => `--ns-${n}:${x}`).join(';')
  const root = o.anyTheme ? '' : ':root'
  const rel = o.em ? '.9em' : 'calc(var(--ns-size)*.9)'
  const [spin, text] = o.tags ? ['.ns i', '.ns p'] : ['.nss', '.nst']
  const shadow = (s) => `0 0 ${o.oneShadow ? '.07rem' : s} ${v('shadow-color')}`
  let c = '@keyframes nsf{0%{opacity:0}}'
  if (!o.fallbacks) c += `:where(:root){${decl({ ...L, ...plain })}}`
  if (!o.noDark && !ld) {
    if (o.fallbacks) throw Error('fallbacks need lightDark')
    c += `@media (prefers-color-scheme:dark){:where(:root:not([data-theme=light])){${decl(D)}}}:where(:root[data-theme=dark]){${decl(D)}}`
  }
  c += ':where(:has(>.ns)){position:relative}'
  c += `.ns{position:absolute;inset:0;z-index:${v('z-index')};display:flex;` +
    (o.place ? 'place-content:center;place-items:center;' : 'justify-content:center;align-items:center;') +
    (o.emptyGap ? '' : `gap:${rel};`) +
    `background:${v('bg')};` +
    (o.noBlur ? '' : (o.noPrefix ? '' : `-webkit-backdrop-filter:${v('blur')};`) + `backdrop-filter:${v('blur')};`) +
    `border-radius:inherit;color:${v('color')};font:${v('weight')} ${v('size')} ${v('font')},sans-serif;` +
    (o.noShadow ? '' : `text-shadow:${shadow('.06rem')};`) +
    (ld ? 'color-scheme:light dark;' : '') +
    'animation:nsf .2s backwards}'
  if (ld) c += `${root}[data-theme=light] .ns{color-scheme:light}${root}[data-theme=dark] .ns{color-scheme:dark}`
  const cap = 'max-width:min(40rem,80dvw)'
  if (o.nested) c += `body>.ns{position:fixed${o.noEllipsis || o.oneCap ? '' : `;${text.replace('.ns ', '')}{${cap}}`}}`
  else c += 'body>.ns{position:fixed}'
  const inner = []
  if (o.tags) inner.push('margin:0')
  if (!o.noEllipsis) inner.push(`max-width:${o.oneCap ? 'min(40rem,80% - .9em)' : `calc(80% - ${o.em ? '.9em' : 'var(--ns-size)*.9'})`};overflow:hidden;white-space:nowrap;text-overflow:ellipsis`)
  // a UA margin on <p> is reset by the same rule that would add the gap
  const rule = inner.length ? `${text}{${inner.join(';')}}` : ''
  if (o.nested) c = c.replace('body>.ns{', () => rule + 'body>.ns{')
  else c += rule + (o.noEllipsis || o.oneCap ? '' : `body>.ns ${text.replace('.ns ', '')}{${cap}}`)
  c += o.emptyGap ? `${text}:not(:empty){margin-left:${rel}}` : `${text}:empty{display:none}`
  c += `${spin}{width:${rel};aspect-ratio:1;border-radius:50%;background:${o.tags || o.em ? 'currentColor' : v('color')};` +
    (o.noShadow ? '' : `box-shadow:${shadow('.07rem')};`) + 'animation:nsf 1s infinite alternate}'
  if (!o.noReduced) c += `@media (prefers-reduced-motion:reduce){.ns{animation-duration:0s}${spin}{animation-duration:4s}}`
  return c
}
