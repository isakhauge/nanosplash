// PROTOTYPE. Source of each model. Constants in CAPITALS are fixed at build time.
// Shared parts: everything that is not about how splashes are found and stored.
const head = `
import css from 'virtual:css'
import { version } from 'virtual:version'
let nextId = 0
const REDUCED = '(prefers-reduced-motion:reduce)'
`
const markup = `(INLINE_STYLE ? '<style>' + css + '</style>' : '') + '<div class=nss></div><div class=nst></div>'`
// Make the element for a new splash in \`host\`
const make = `
    if (!INLINE_STYLE && !document.querySelector('#ns'))
      document.head.insertAdjacentHTML('beforeend', '<style id=ns>' + css + '</style>')
    host.insertAdjacentHTML('afterbegin', '<div class=ns role=status aria-live=polite>' + ${markup} + '</div>')
    el = host.firstChild
    if (HOST_CLASS) host.classList.add('nsh')
    host.ariaBusy = true
`
const resolve = `const host = inside ? inside.prepend ? inside : document.querySelector(inside) : document.body
    if (!host) return null`
const label = `const slot = el.lastChild
    if (slot.textContent !== (text ||= '')) {
      slot.textContent = text
      if (slot.animate && !matchMedia(REDUCED).matches) slot.animate({ opacity: [0, 1] }, 300)
    }`
const clean = `if (host) {
      if (HOST_CLASS) host.classList.remove('nsh')
      host.ariaBusy = null
      if (PSEUDO && TIMING) host.style.removeProperty('--ns-show-delay')
    }`
const delay = `if (TIMING) {
      if (PSEUDO) host.style.setProperty('--ns-show-delay', showDelay + 'ms')
      else el.style.animationDelay = showDelay + 'ms'
    }`
const api = `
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
}
`
// s: the object that holds x (pending removal), v (visible from), u (keep until)
// Timer: wait with setTimeout, then fade.
// Hold 'delay': let the fade's own delay do the waiting, so that one cancel() undoes both.
const leave = (el) => `
const leave = (s) => {
  if (!s || s.x) return
  const now = performance.now()
  const remove = () => drop(s)
  const fades = ${el}.animate && !matchMedia(REDUCED).matches
  const wait = TIMING ? s.u - now : 0
  if (TIMING && now < s.v) return remove()
  if (HOLD_DELAY) {
    if (!${el}.animate) return remove()
    s.x = ${el}.animate({ opacity: 0 }, TIMING ? { duration: fades ? 300 : 0, delay: wait > 0 ? wait : 0 } : fades ? 300 : 0)
    s.x.onfinish = remove
    if (PSEUDO) s.y = ${el}.parentNode?.animate({ opacity: 0 }, { duration: fades ? 300 : 0, delay: wait > 0 ? wait : 0, pseudoElement: '::before' })
    return
  }
  const go = () => {
    if (!fades) return remove()
    s.x = ${el}.animate({ opacity: 0 }, 300)
    s.x.onfinish = remove
    if (PSEUDO) s.y = ${el}.parentNode?.animate({ opacity: 0 }, { duration: 300, pseudoElement: '::before' })
  }
  if (TIMING && wait > 0) s.x = setTimeout(go, wait)
  else go()
}
`
const rescue = `
    if (!HOLD_DELAY && TIMING) clearTimeout(s.x)
    s.x?.cancel?.()
    if (PSEUDO) s.y?.cancel()
    s.x = 0`
const stamp = `if (TIMING) s.u = (s.v = performance.now() + showDelay) + minDuration`
const open = `
export const useNs = ({ showDelay = 0, minDuration = 0 } = {}) => {`

export const models = {
  // Today's way: find splashes in the page, state on the element
  query: head + `
const own = () => [...document.querySelectorAll('.ns')].filter((e) => e.i).sort((a, b) => a.i - b.i)
const drop = (s) => {
    const host = s.parentNode
    s.remove()
    ${clean}
}` + leave('s') + open + `
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    ${resolve}
    let el = [...host.children].find((e) => e.i)
    if (!el) {${make}
      el.i = ++nextId
    }
    const s = el
    ${rescue}
    ${stamp}
    ${delay}
    ${label}
    return s.i
  }
  const hide = (id) => {
    if (id === '*') own().map(leave)
    else leave(own().find((s) => (id ? s.i === id : !s.x)))
  }` + api,

  // A list of live splash elements, oldest first; state on the element
  list: head + `
let live = []
const drop = (s) => {
    const host = s.parentNode
    live = live.filter((e) => e !== s)
    s.remove()
    ${clean}
}` + leave('s') + open + `
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    ${resolve}
    let el = live.find((e) => e.parentNode === host)
    if (!el) {${make}
      el.i = ++nextId
      live.push(el)
    }
    const s = el
    ${rescue}
    ${stamp}
    ${delay}
    ${label}
    return s.i
  }
  const hide = (id) => {
    if (id === '*') live.map(leave)
    else leave(live.find((s) => (id ? s.i === id : !s.x && s.isConnected)))
  }` + api,

  // A list of plain records that point at the element and its host
  records: head + `
let live = []
const drop = (s) => {
    const { host } = s
    live = live.filter((r) => r !== s)
    s.el.remove()
    ${clean}
}` + leave('s.el') + open + `
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    ${resolve}
    let el
    let s = live.find((r) => r.el.parentNode === host)
    if (s) el = s.el
    else {${make}
      live.push((s = { el, host, i: ++nextId }))
    }
    ${rescue}
    ${stamp}
    ${delay}
    ${label}
    return s.i
  }
  const hide = (id) => {
    if (id === '*') live.map(leave)
    else leave(live.find((s) => (id ? s.i === id : !s.x && s.el.isConnected)))
  }` + api,

  // A Map from host to splash element; the map's order is the age
  map: head + `
const live = new Map()
const drop = (s) => {
    const host = s.h
    if (live.get(host) === s) live.delete(host)
    s.remove()
    ${clean}
}` + leave('s') + open + `
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    ${resolve}
    let el = live.get(host)
    if (el?.parentNode !== host) {
      live.delete(host)
      ${make}
      el.i = ++nextId
      live.set((el.h = host), el)
    }
    const s = el
    ${rescue}
    ${stamp}
    ${delay}
    ${label}
    return s.i
  }
  const hide = (id) => {
    const all = [...live.values()]
    if (id === '*') all.map(leave)
    else leave(all.find((s) => (id ? s.i === id : !s.x && s.isConnected)))
  }` + api,

  // Each splash is a closure: a Set of functions that hide themselves when asked
  closures: head + `
const live = new Set()` + open + `
  const show = (text, inside) => {
    if (Array.isArray(text)) return run(text, inside)
    ${resolve}
    let s = [...live].find((f) => f.el.parentNode === host)
    let el
    if (s) el = s.el
    else {${make}
      const drop = () => {
        live.delete(s)
        el.remove()
        ${clean}
      }
      s = (id) => {
        if (id ? id === '*' || id === s.i : !s.x && el.isConnected) {
          leave(s)
          return 1
        }
      }
      ${leave('el').replace('drop(s)', 'drop()')}
      s.el = el
      s.i = ++nextId
      live.add(s)
    }
    ${rescue}
    ${stamp}
    ${delay}
    ${label}
    return s.i
  }
  const hide = (id) => {
    for (const f of [...live]) if (f(id) && id !== '*') break
  }` + api,
}
