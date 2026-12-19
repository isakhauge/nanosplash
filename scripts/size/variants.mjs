// The features that can be removed, and the variants that are measured.
import fs from 'node:fs'
import path from 'node:path'

/** Every switch in `source/*.tpl` and in the transforms below. */
export const FEATURES = [
  // Documented
  'jobs',
  'shuffle',
  'exit',
  'enter',
  'showDelay',
  'minDuration',
  'hideOldest',
  'fifoSort',
  'hideAll',
  'recycle',
  'animateFallback',
  'reducedJs',
  'reducedCss',
  'darkOS',
  'darkAttr',
  'shadow',
  'blur',
  'a11y',
  'version',
  // Not documented
  'staleStyle',
  'matchMediaFallback',
  'foreignDefaults',
  'detached',
  'emptyHide',
  'pendingGuard',
  'cancelDeferred',
  'midShuffle',
  'shuffleFinally',
  'firstChild',
  'loadEvent',
  'showDelayDefault',
  'truncate',
  'bodyLabelWidth',
  'emptySlot',
  'radius',
  // Structure only: no behaviour depends on these
  'emptyJobs',
  'arc',
  'names',
  'doc',
  'bod',
  'toArray',
  'all',
  'first',
  'parseRef',
  'div',
  'parseHtml',
]

const HELPERS = [
  'doc',
  'bod',
  'toArray',
  'all',
  'first',
  'parseRef',
  'div',
  'parseHtml',
]

/** Removing the first feature leaves the others without any effect. */
const IMPLIES = {
  recycle: ['shuffle', 'cancelDeferred'],
  shuffle: ['midShuffle', 'shuffleFinally'],
  exit: ['midShuffle'],
  jobs: ['emptyJobs'],
  hideOldest: ['fifoSort'],
  reducedJs: ['matchMediaFallback'],
  showDelay: ['showDelayDefault'],
  minDuration: ['cancelDeferred'],
  truncate: ['bodyLabelWidth'],
}

/** Turn a list of removed features into the full set of switches. */
export function switches(removed) {
  const on = Object.fromEntries(FEATURES.map((f) => [f, true]))
  const remove = (f) => {
    if (!(f in on)) throw Error(`unknown feature ${f}`)
    on[f] = false
    IMPLIES[f]?.forEach(remove)
  }
  removed.forEach(remove)
  if (!on.shuffle && !on.exit) {
    for (const f of ['animateFallback', 'reducedJs', 'matchMediaFallback'])
      on[f] = false
  }
  if (!on.minDuration && !on.exit) on.pendingGuard = false
  if (!on.minDuration && !on.showDelay) on.foreignDefaults = false
  return on
}

/** Resolve the `//#if`, `//#elif`, `//#else` and `//#endif` lines. */
function render(template, on) {
  const test = (expression) =>
    Boolean(
      new Function(...FEATURES, `return (${expression})`)(
        ...FEATURES.map((f) => on[f]),
      ),
    )
  const out = []
  // One entry per open block: is it shown now, and was any branch taken?
  const stack = []
  for (const line of template.split('\n')) {
    const [, directive, expression] =
      line.match(/^\/\/#(if|elif|else|endif)\b(.*)$/) ?? []
    const top = stack.at(-1)
    if (directive === 'if') {
      const shown = test(expression)
      stack.push({ shown, taken: shown })
    } else if (directive === 'elif') {
      top.shown = !top.taken && test(expression)
      top.taken ||= top.shown
    } else if (directive === 'else') {
      top.shown = !top.taken
      top.taken = true
    } else if (directive === 'endif') {
      stack.pop()
    } else if (stack.every((block) => block.shown)) {
      out.push(line)
    }
  }
  if (stack.length) throw Error('unclosed //#if')
  return out.join('\n')
}

/** Replace, and fail when there was nothing to replace. */
const swap = (code, from, to) => {
  const next = code.replace(from, to)
  if (next === code) throw Error(`no match for ${from}`)
  return next
}

/** Write each removed helper out where it was called. */
function inlineHelpers(code, on) {
  if (!on.parseRef) {
    code = swap(
      code,
      'parseRef(inside)',
      `(inside instanceof Element
      ? inside
      : (first(doc(), inside as string) as Element))`,
    )
  }
  if (!on.div) {
    const spinner = on.arc ? 'spinner.append(svg)\n' : ''
    code = swap(
      code,
      /const node = div\([^]*?\) as INSElement\n/,
      `const node = doc().createElement('div') as INSElement
    const spinner = doc().createElement('div')
    const slot = doc().createElement('div')
    node.classList.add(ClassNames.ns)
    spinner.classList.add(ClassNames.nsSpinner)
    ${spinner}    slot.classList.add(ClassNames.nsText)
    node.append(spinner, slot)
`,
    )
  }
  if (!on.parseHtml) {
    const make = on.div ? 'div()' : `doc().createElement('div')`
    if (on.arc) {
      code = swap(
        code,
        /const svg = parseHtml\((.*)\) as Element/,
        `const holder = ${make}
    holder.innerHTML = $1
    const svg = holder.firstChild as Element`,
      )
    }
    if (on.staleStyle) {
      code = swap(
        code,
        /=>\s*parseHtml\((.*)\) as HTMLStyleElement/,
        `=> {
    const holder = ${make}
    holder.innerHTML = $1
    return holder.firstChild as HTMLStyleElement
  }`,
      )
    } else {
      code = swap(
        code,
        /doc\(\)\.head\.append\(parseHtml\((.*)\)\)/,
        `const holder = ${make}
      holder.innerHTML = $1
      doc().head.append(holder.firstChild as Element)`,
      )
    }
  }
  if (!on.first)
    code = swap(
      code,
      /\bfirst\((ns|doc\(\)), ([^)]+)\)/g,
      '$1.querySelector($2)',
    )
  if (!on.all)
    code = swap(
      code,
      'all(doc(), Selectors.ns)',
      'toArray(doc().querySelectorAll(Selectors.ns))',
    )
  if (!on.toArray) code = swap(code, /\btoArray\(/g, 'Array.from(')
  if (!on.bod) code = swap(code, 'bod()', 'doc().body')
  if (!on.doc) code = swap(code, /\bdoc\(\)/g, 'document')
  return code
}

/** Drop the helpers that nothing calls any more, and inline the rest. */
function trimDomUtils(source, ns, on) {
  // The comment above each helper travels with it
  const [head, ...blocks] = source.split(
    /(?=\/\*\*\n(?: \*.*\n)+export const )/,
  )
  let kept = blocks.map((code) => ({
    name: code.match(/export const (\w+)/)[1],
    code,
  }))
  for (const block of kept) {
    const [comment, body] = block.code.split(/(?=export const )/)
    let code = body
    const called = code.replace(/export const \w+/, '')
    if (!on.first && /\bfirst\(/.test(called))
      code = code.replace(/first\(doc\(\), ref\)/, 'doc().querySelector(ref)')
    if (!on.all && /\ball\(scope/.test(called))
      code = code.replace(
        'all(scope, selector)',
        'toArray(scope.querySelectorAll(selector))',
      )
    if (!on.toArray && block.name !== 'toArray')
      code = code.replace(/\btoArray\(/g, 'Array.from(')
    if (!on.div && block.name !== 'div')
      code = code.replace('= div()', `= doc().createElement('div')`)
    if (!on.doc && block.name !== 'doc')
      code = code.replace(/\bdoc\(\)/g, 'document')
    block.code = comment + code
  }
  for (let before = -1; before !== kept.length;) {
    before = kept.length
    kept = kept.filter(({ name }) => {
      const call = new RegExp(`\\b${name}\\(`)
      return (
        call.test(ns) || kept.some((b) => b.name !== name && call.test(b.code))
      )
    })
  }
  return head + kept.map((b) => b.code).join('')
}

/** Remove imported names that the code no longer uses. */
function trimImports(code) {
  return code.replace(
    /import (type )?\{([^}]*)\} from '([^']*)'\n/g,
    (whole, type, names, from, at) => {
      const rest = code
        .slice(at + whole.length)
        .replace(/^import .*$/gm, '')
        .replace(/'[^'\n]*'/g, '')
      const used = names
        .split(',')
        .map((n) => n.trim())
        .filter((n) => n && new RegExp(`(?<!\\.)\\b${n}\\b`).test(rest))
      return used.length
        ? `import ${type ?? ''}{ ${used.join(', ')} } from '${from}'\n`
        : ''
    },
  )
}

const CLASS = { ns: 'ns', nsHost: 'nsh', nsText: 'nst', nsSpinner: 'nss' }

/** Write the variant without the `removed` features into a repository copy. */
export function writeVariant(dir, removed) {
  const on = switches(removed)
  const template = (name) =>
    fs.readFileSync(path.join(import.meta.dirname, 'source', name), 'utf8')
  const file = (name) => path.join(dir, name)

  let ns = inlineHelpers(render(template('ns.ts.tpl'), on), on)
  if (!on.exit) ns = ns.replace(/\bleaveNs\(/g, 'removeNsNow(')
  if (!on.foreignDefaults) {
    ns = ns.replace(/\(?\bns\.(ns\w+) \?\? 0\)?/g, '(ns.$1 as number)')
    if (on.shuffle)
      ns = ns.replace(
        /(first\(ns, Selectors\.nsText\)|ns\.querySelector\(Selectors\.nsText\))\?\./,
        '($1 as Element).',
      )
  }
  if (!on.names) {
    ns = ns
      .replace(/\bClassNames\.(\w+)/g, (_, k) => `'${CLASS[k]}'`)
      .replace(/\bSelectors\.(\w+)/g, (_, k) => `'.${CLASS[k]}'`)
  }
  const utils = file('src/utils/dom-utils.ts')
  const trimmed = trimDomUtils(fs.readFileSync(utils, 'utf8'), ns, on)
  fs.writeFileSync(utils, trimImports(trimmed))
  fs.writeFileSync(file('src/composables/ns.ts'), trimImports(ns))
  fs.writeFileSync(file('src/style/ns.css'), render(template('ns.css.tpl'), on))
  if (!on.loadEvent) {
    const iife = file('src/iife.ts')
    const code = fs.readFileSync(iife, 'utf8')
    fs.writeFileSync(
      iife,
      swap(code, /window\.addEventListener[^]*$/, 'window.ns = useNs()\n'),
    )
  }
  return on
}

const UNDOCUMENTED = FEATURES.slice(
  FEATURES.indexOf('staleStyle'),
  FEATURES.indexOf('emptyJobs'),
)
/** Undocumented, but the result would look or behave wrongly without them. */
const LAYOUT = ['truncate', 'bodyLabelWidth', 'emptySlot', 'radius']
const STRUCTURE = ['emptyJobs', 'names', ...HELPERS]
const MOTION = ['shuffle', 'exit', 'enter']
const TIMING = ['showDelay', 'minDuration']
const THEME = ['darkOS', 'darkAttr', 'shadow', 'blur']
const REDUCED = ['reducedJs', 'reducedCss']
const OPTIONAL = [
  ...UNDOCUMENTED,
  ...STRUCTURE,
  ...MOTION,
  ...TIMING,
  ...THEME,
  ...REDUCED,
  'jobs',
  'hideOldest',
  'hideAll',
  'recycle',
  'animateFallback',
]

const single = (group, names) =>
  names.map((name) => ({ group, name, removed: [name] }))

/** Rows of the table. `removed` lists the features taken out. */
export const VARIANTS = [
  { group: 'baseline', name: 'baseline', removed: [] },
  ...single('documented', FEATURES.slice(0, FEATURES.indexOf('staleStyle'))),
  ...single('undocumented', UNDOCUMENTED),
  ...single('structure', ['emptyJobs', 'arc', 'names', ...HELPERS]),
  ...[
    ['allHelpers', HELPERS],
    ['structureAll', STRUCTURE],
    ['dark', ['darkOS', 'darkAttr']],
    ['reduced', REDUCED],
    ['webAnimations', ['shuffle', 'exit']],
    ['motion', MOTION],
    ['motionAndReduced', [...MOTION, ...REDUCED]],
    ['timing', TIMING],
    ['hideModes', ['hideOldest', 'hideAll']],
    ['theme', THEME],
    ['undocumentedJs', UNDOCUMENTED.filter((f) => !LAYOUT.includes(f))],
    ['undocumentedAll', UNDOCUMENTED],
    ['documentedOnly', [...UNDOCUMENTED, ...STRUCTURE]],
    ['documentedOnlyDot', [...UNDOCUMENTED, ...STRUCTURE, 'arc']],
    ['documentedNoMotion', [...UNDOCUMENTED, ...STRUCTURE, ...MOTION]],
    [
      'documentedNoMotionDot',
      [...UNDOCUMENTED, ...STRUCTURE, ...MOTION, 'arc'],
    ],
    // The CDN script calls useNs() without options, so it cannot use timing
    ['documentedNoTiming', [...UNDOCUMENTED, ...STRUCTURE, ...TIMING]],
    [
      'documentedNoTimingNoMotionDot',
      [...UNDOCUMENTED, ...STRUCTURE, ...TIMING, ...MOTION, 'arc'],
    ],
    ['floor', OPTIONAL],
    ['floorDot', [...OPTIONAL, 'arc']],
  ].map(([name, removed]) => ({ group: 'together', name, removed })),
  // What a feature costs when nothing else is there to share bytes with
  ...[
    ['jobs'],
    ['recycle'],
    ['shuffle', 'recycle'],
    ['exit', 'recycle'],
    ['shuffle', 'exit', 'recycle'],
    ['enter'],
    ['showDelay'],
    ['minDuration'],
    ['showDelay', 'minDuration'],
    ['hideOldest', 'fifoSort'],
    ['hideAll'],
    ['darkOS', 'darkAttr'],
    ['reducedCss'],
    ['shadow'],
    ['blur'],
    ['truncate', 'bodyLabelWidth'],
    ['emptyHide'],
  ].map((kept) => ({
    group: 'floor plus',
    name: `+${kept.join('+')}`,
    removed: OPTIONAL.filter((f) => !kept.includes(f)),
  })),
]
