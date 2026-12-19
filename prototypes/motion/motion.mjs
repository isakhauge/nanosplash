// PROTOTYPE. Ways to animate showing, label changes and hiding, around the model (#72),
// stylesheet (#73) and spinner (#70) already chosen.
const S = '0 0 .07rem var(--ns-shadow-color,light-dark(#00000040,#ffffff59))'
// o.ns, o.nst: extra declarations; o.keys: extra rules; o.still: reduced-motion rules for .ns and .nst
export const sheet = (o) => `${o.keys}:where(:has(>.ns)){position:relative}.ns{position:absolute;inset:0;z-index:var(--ns-z-index,9999999999);display:flex;place-content:center;place-items:center;gap:.9em;background:var(--ns-bg,light-dark(#ffffffe6,#09090bd9));-webkit-backdrop-filter:var(--ns-blur,blur(5px));backdrop-filter:var(--ns-blur,blur(5px));border-radius:inherit;color:var(--ns-color,light-dark(DarkSlateGray,#fafafa));font:var(--ns-weight,400) var(--ns-size,20px) var(--ns-font,Inter,Helvetica,Arial),sans-serif;text-shadow:${S};color-scheme:light dark${o.ns}}:root[data-theme=light] .ns{color-scheme:light}:root[data-theme=dark] .ns{color-scheme:dark}body>.ns{position:fixed}.nst{max-width:min(40rem,80% - .9em);overflow:hidden;white-space:nowrap;text-overflow:ellipsis${o.nst}}.nst:empty{display:none}@keyframes nsd{50%{stroke-dasharray:16 6}to{stroke-dashoffset:-44}}.nss{width:.9em;filter:drop-shadow(${S});fill:none;stroke:currentColor;stroke-linecap:round;stroke-dasharray:1 21;animation:nsd 2s linear infinite${o.nss ?? ''}}@media (prefers-reduced-motion:reduce){${o.still}.nss{animation-duration:12s}}`

const FADE = '@keyframes nsf{0%{opacity:0}}'
const R = `matchMedia('(prefers-reduced-motion:reduce)').matches`
const cssDelay = `if (TIMING) s.style.animationDelay = showDelay + 'ms'`
const textWaapi = `const slot = s.lastChild
    if (slot.textContent !== (text ||= '')) {
      slot.textContent = text
      FADE_LABEL
    }`
// A fresh element restarts its CSS animation by itself
const textCss = `const slot = s.lastChild
    if (slot.textContent !== (text ||= '')) {
      const next = slot.cloneNode()
      next.textContent = text
      slot.replaceWith(next)
    }`
const waapiLeave = (frames) => `
  const now = performance.now()
  const go = () => {
    if (!s.animate || ${R}) return drop(s)
    s.x = s.animate(${frames}, 300)
    s.x.onfinish = () => drop(s)
  }
  if (TIMING && now < s.v) drop(s)
  else if (TIMING && s.u > now) s.x = setTimeout(go, s.u - now)
  else go()`
const waapiRescue = `if (TIMING) clearTimeout(s.x)
    s.x?.cancel?.()
    s.x = 0`
const DUR = `(parseFloat(getComputedStyle(s).transitionDuration) || 0) * 1000`
const cssRescue = `clearTimeout(s.x)
    s.style.opacity = ''
    s.x = 0`
const cssLeave = `
  const now = performance.now()
  const go = () => {
    const time = ${DUR}
    s.style.opacity = 0
    if (time) s.x = setTimeout(drop, time, s)
    else drop(s)
  }
  if (TIMING && now < s.v) drop(s)
  else if (TIMING && s.u > now) s.x = setTimeout(go, s.u - now)
  else go()`
const cssLeaveOne = `
  const now = performance.now()
  const wait = TIMING && s.u > now ? s.u - now : 0
  const time = TIMING && now < s.v ? 0 : wait + ${DUR}
  s.style.transitionDelay = wait + 'ms'
  s.style.opacity = 0
  if (time) s.x = setTimeout(drop, time, s)
  else drop(s)`
const inCss = `;animation:nsf .2s backwards`
const labelFade = `if (slot.animate && !${R}) slot.animate({ opacity: [0, 1] }, 300)`
const trans = ';transition:opacity .3s'
const cssMotion = { keys: FADE, ns: inCss + trans, nst: ';animation:nsf .3s', still: '.ns,.nst{animation-duration:0s;transition:none}' }
const noCss = { keys: '', ns: '', nst: '', still: '' }
function scripted(title, args, frames, f, exitDirect) {
  return { title, css: noCss, enter: '', rescue: waapiRescue,
    head: `const play = ${args} => el.animate?.(${frames}, { duration: ${R} ? 0 : 300, delay, fill: 'backwards' })`,
    fresh: `play(s, ${f.enter}, showDelay)`,
    text: textWaapi.replace('FADE_LABEL', `play(slot, ${f.label})`),
    leave: exitDirect ? waapiLeave(f.exit) : waapiLeave(f.exit).replace(/s\.animate\((.*), 300\)/, (_, x) => `play(s, ${x})`) }
}
function pairText(label) {
  return `const slot = s.lastChild
    if (slot.textContent !== (text ||= '')) {
      slot.textContent = text
      ;[...s.children].map((el) => play(el, ${label}))
    }`
}
function pair(title, frames, enter, label) {
  return { ...scripted('Pair: ' + title, '(el, frames, delay)', frames, { enter, label, exit: '{ opacity: 0 }' }, true), text: pairText(label) }
}
export const motions = {
  standIn: { title: 'Fades, mixed', leave: waapiLeave('{ opacity: 0 }'), rescue: waapiRescue, enter: cssDelay, text: textWaapi.replace('FADE_LABEL', labelFade),
    css: { keys: FADE, ns: inCss, nst: '', still: '.ns{animation-duration:0s}' } },
  waapi: { title: 'Fades, all script', leave: waapiLeave('{ opacity: 0 }'), rescue: waapiRescue,
    head: `const fadeIn = (el, delay) => el.animate?.({ opacity: [0, 1] }, { duration: ${R} ? 0 : 300, delay, fill: 'backwards' })`,
    enter: '', fresh: `fadeIn(s, TIMING ? showDelay : 0)`, text: textWaapi.replace('FADE_LABEL', 'fadeIn(slot)'), css: { keys: '', ns: '', nst: '', still: '' } },
  cssLabel: { title: 'Fades, script only for hiding', leave: waapiLeave('{ opacity: 0 }'), rescue: waapiRescue, enter: cssDelay, text: textCss,
    css: { keys: FADE, ns: inCss, nst: ';animation:nsf .3s', still: '.ns,.nst{animation-duration:0s}' } },
  css: { title: 'Fades, all CSS', leave: cssLeave, rescue: cssRescue, enter: cssDelay, text: textCss, css: cssMotion },
  cssOne: { title: 'Fades, all CSS, one timer', leave: cssLeaveOne, rescue: cssRescue, enter: cssDelay, text: textCss, css: cssMotion },
  // Variations of the cheapest mechanism, "all script"
  frames: scripted('Fades, all script, shared', `(el, frames, delay)`, `frames`, { enter: '{ opacity: [0, 1] }', label: '{ opacity: [0, 1] }', exit: '{ opacity: 0 }' }),
  labelRise: scripted('New label rises', `(el, frames, delay)`, `frames`, { enter: '{ opacity: [0, 1] }', label: `{ opacity: [0, 1], translate: ['0 .6em', 0] }`, exit: '{ opacity: 0 }' }),
  pairRise: { ...scripted('Spinner and new label rise', `(el, frames, delay)`, `frames`, { enter: '{ opacity: [0, 1] }', label: '', exit: '{ opacity: 0 }' }),
    text: `const slot = s.lastChild
    if (slot.textContent !== (text ||= '')) {
      slot.textContent = text
      for (const el of [slot, slot.previousSibling]) play(el, { opacity: [0, 1], translate: ['0 .6em', 0] })
    }` },
  allRise: scripted('Everything rises', `(el, y, delay)`, `{ opacity: [0, 1], translate: [y, 0] }`, { enter: `0`, label: `'0 .6em'`, exit: `{ opacity: 0, translate: '0 -.6em' }` }, true),
  // The same motion as pairRise, written shorter
  pairA: pair('children', 'frames', '{ opacity: [0, 1] }', `{ opacity: [0, 1], translate: ['0 .6em', 0] }`),
  pairB: pair('children, first keyframe only', 'frames', '[{ opacity: 0 }, {}]', `[{ opacity: 0, translate: '0 .6em' }, {}]`),
  pairC: pair('children, distance as argument', '[{ opacity: 0, translate: frames }, {}]', `0`, `'0 .6em'`),
  pairD: pair('children, distance, shared string', '[{ opacity: 0, translate: frames }, {}]', `'0 0'`, `'0 .6em'`),
  pairE: pair('distance in px, default', '[{ opacity: 0, translate: "0 " + frames + "px" }, {}]', `0`, `13`),
  pairF: { ...pair('distance, plain loop', '[{ opacity: 0, translate: frames }, {}]', `0`, `'0 .6em'`), text: pairText(`'0 .6em'`).replace('[...s.children].map((el) => play(el', 'for (const el of s.children) (play(el') },
}
export const source = (m) => `
import css from 'virtual:css'
import { version } from 'virtual:version'
let nextId = 0
let live = []
${m.head ?? ''}
const drop = (s) => {
  const host = s.parentNode
  live = live.filter((e) => e !== s)
  s.remove()
  if (host) host.ariaBusy = null
}
const leave = (s) => {
  if (!s || s.x) return
  ${m.leave}
}
export const useNs = ({ showDelay = 0, minDuration = 0 } = {}) => {
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    const host = inside ? inside.prepend ? inside : document.querySelector(inside) : document.body
    if (!host) return null
    let s = live.find((e) => e.parentNode === host)
    if (!s) {
      host.insertAdjacentHTML('afterbegin', '<div class=ns role=status aria-live=polite><style>' + css + '</style><svg class=nss viewBox="-4 -4 8 8" aria-hidden=true><circle r=3.5 /></svg><div class=nst></div></div>')
      s = host.firstChild
      host.ariaBusy = true
      s.i = ++nextId
      live.push(s)
      ${m.fresh ?? ''}
    }
    ${m.rescue}
    if (TIMING) s.u = (s.v = performance.now() + showDelay) + minDuration
    ${m.enter}
    ${m.text}
    return s.i
  }
  const hide = (id) => {
    if (id === '*') live.map(leave)
    else leave(live.find((s) => (id ? s.i === id : !s.x && s.isConnected)))
  }
  const run = async (jobs, inside) => {
    const one = typeof jobs[1] === 'function'
    const results = []
    let id
    try {
      for (const [text, job] of one ? [jobs] : jobs) {
        id = show(text, inside)
        results.push(await job())
      }
    } finally {
      if (id) hide(id)
    }
    return one ? results[0] : results
  }
  return { show, hide, version }
}`
