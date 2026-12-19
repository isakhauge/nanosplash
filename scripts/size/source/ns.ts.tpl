import style from '@/style/ns.css?inline'
import type {
  INanosplash,
  NsLabel,
  NsLabeledJob,
  NsOptions,
  NsShowInput,
} from '@/types/interfaces/INanosplash'
import type { Func } from '@/types/generic/function.ts'
import type { INSElement } from '@/types/interfaces/INSElement'
import {
  all,
  bod,
  div,
  doc,
  first,
  parseHtml,
  parseRef,
  toArray,
} from '@/utils/dom-utils.ts'
import { ClassNames, Selectors } from '@/constants/ns.ts'
import type { HTMLString } from '@/types/semantic/string.ts'
import type { ElementRef } from '@/types/dom.ts'
import type { int } from '@/types/semantic/number.ts'
import { version } from '@/../package.json'

let nextNsId = 1

//#if jobs
const isLabeledJob = (input?: NsShowInput): input is NsLabeledJob<unknown> =>
  Array.isArray(input) && typeof input[1] === 'function'

//#endif
//#if shuffle || exit
const PHASE_MS = 300
const RISE_PX = 13

//#if shuffle
const ENTER: Keyframe[] = [
  { opacity: 0, transform: `translateY(${RISE_PX}px)` },
  { opacity: 1, transform: 'none' },
]

//#endif
const EXIT: Keyframe[] = [
  { opacity: 0, transform: `translateY(-${RISE_PX}px)` },
]

//#if reducedJs
const prefersReducedMotion = (): boolean =>
//#if matchMediaFallback
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
//#else
  globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
//#endif

//#endif
//#if animateFallback || reducedJs
const canAnimate = (): boolean =>
//#if animateFallback && reducedJs
  typeof Element.prototype.animate === 'function' && !prefersReducedMotion()
//#elif animateFallback
  typeof Element.prototype.animate === 'function'
//#else
  !prefersReducedMotion()
//#endif

//#endif
const play = (
  els: Element[],
  frames: Keyframe[],
  easing: string,
//#if exit
  pseudoElement?: string,
//#endif
): Animation[] =>
  els.map((el) =>
    el.animate(frames, {
      duration: PHASE_MS,
      easing,
      fill: 'forwards',
//#if exit
      pseudoElement,
//#endif
    }),
  )

const settle = (anims: Animation[]): Promise<unknown> =>
  Promise.all(anims.map((a) => a.finished.catch(() => undefined)))

//#if exit && recycle
const stop = (anims?: Animation[]): void => anims?.forEach((a) => a.cancel())
//#else
const stop = (anims: Animation[]): void => anims.forEach((a) => a.cancel())
//#endif

//#endif
//#if showDelay || minDuration
export const useNs = (options?: NsOptions): INanosplash => {
//#else
export const useNs = (): INanosplash => {
//#endif
  const getAllNs: Func<INSElement[]> = () =>
    all(doc(), Selectors.ns) as INSElement[]

  const makeNs: Func<INSElement> = () => {
//#if arc
    const lap = 'a20 20 0 0 1-40 0a20 20 0 0 1 40 0'
    const arc: HTMLString = `<path class=path fill=none d="M45 25${lap.repeat(8)}"/>`
    const svg = parseHtml(`<svg viewBox="0 0 50 50">${arc}</svg>`) as Element

//#if a11y
    svg.setAttribute('aria-hidden', 'true')

//#endif
//#endif
    const node = div(
      ClassNames.ns,
//#if arc
      div(ClassNames.nsSpinner, svg),
//#else
      div(ClassNames.nsSpinner),
//#endif
      div(ClassNames.nsText),
    ) as INSElement

//#if a11y
    node.setAttribute('role', 'status')
    node.setAttribute('aria-live', 'polite')
//#endif
    node.nsId = nextNsId++
    return node
  }

//#if !pendingGuard && !hideOldest
//#elif minDuration && exit
  const isLeaving = (ns: INSElement): boolean =>
    ns.nsHideTimer !== undefined || ns.nsExit !== undefined
//#elif minDuration
  const isLeaving = (ns: INSElement): boolean => ns.nsHideTimer !== undefined
//#elif exit
  const isLeaving = (ns: INSElement): boolean => ns.nsExit !== undefined
//#endif

//#if hideOldest
//#if minDuration || exit || fifoSort
  const nsQueue: Func<INSElement[]> = () =>
    getAllNs()
//#if minDuration || exit
      .filter((x) => !isLeaving(x))
//#endif
//#if fifoSort
      .sort((a, b) => a.nsId - b.nsId)
//#endif

  const peekNsQueue: Func<INSElement | null> = () => nsQueue()[0] ?? null
//#else
  const peekNsQueue: Func<INSElement | null> = () => getAllNs()[0] ?? null
//#endif

//#endif
//#if shuffle || exit
  const pairOf = (ns: INSElement): Element[] => [
    first(ns, Selectors.nsSpinner) as Element,
    first(ns, Selectors.nsText) as Element,
  ]

//#endif
  const writeText = (ns: INSElement, text: string): void => {
    ;(first(ns, Selectors.nsText) as HTMLElement).textContent = text
  }

//#if shuffle
  const shuffle = async (ns: INSElement): Promise<void> => {
    const pair = pairOf(ns)
    const slot = pair[1] as HTMLElement
//#if animateFallback || reducedJs
    if (!canAnimate()) {
      writeText(ns, ns.nsLabel as string)
      return
    }
//#endif
    ns.nsShuffling = true
//#if shuffleFinally
    try {
//#endif
//#if exit && midShuffle
      while (slot.textContent !== ns.nsLabel && !ns.nsExit) {
//#else
      while (slot.textContent !== ns.nsLabel) {
//#endif
        const out = play(pair, EXIT, 'ease-in')
        await settle(out)
//#if exit && midShuffle
        if (ns.nsExit) break // hide() took over; leave the pair gone
//#endif
        writeText(ns, ns.nsLabel as string)
        const enter = play(pair, ENTER, 'ease-out')
        stop(out)
        await settle(enter)
        stop(enter)
      }
//#if shuffleFinally
    } finally {
      ns.nsShuffling = false
    }
//#else
    ns.nsShuffling = false
//#endif
  }

  const setNsText = (ns: INSElement, text?: string): void => {
    const prev = ns.nsLabel
    ns.nsLabel = text || ''
    if (prev === undefined) {
      writeText(ns, ns.nsLabel)
    } else if (
      !ns.nsShuffling &&
      first(ns, Selectors.nsText)?.textContent !== ns.nsLabel
    ) {
      void shuffle(ns)
    }
  }

//#endif
  const mountNs = (ns: INSElement, parent: Element): void => {
//#if firstChild
    const child = parent.firstElementChild
    if (child) {
      parent.insertBefore(ns, child)
    } else {
      parent.append(ns)
    }
//#else
    parent.append(ns)
//#endif
    parent.classList.add(ClassNames.nsHost)
//#if a11y
    parent.setAttribute('aria-busy', 'true')
//#endif
  }

//#if showDelay || minDuration
  const applyTiming = (ns: INSElement, parent: Element): void => {
    ns.nsShownAt = performance.now()
//#if showDelay
    ns.nsShowDelay = options?.showDelay ?? 0
//#endif
//#if minDuration
    ns.nsMinDuration = options?.minDuration ?? 0
//#endif
//#if showDelay
    ;(parent as HTMLElement).style.setProperty(
      '--ns-show-delay',
      ns.nsShowDelay + 'ms',
    )
//#else
    void parent
//#endif
  }

//#endif
  const getNsInside = (parent: Element): INSElement | undefined => {
    const children = toArray(parent.children) as INSElement[]
    return children.find((v) => v.classList.contains(ClassNames.ns))
  }

  const showPlain = (label?: NsLabel, inside?: ElementRef): int | null => {
    const parent = inside ? parseRef(inside) : bod()
    if (!parent) return null

    ensureStyle()
//#if recycle
    let ns: INSElement

    const recycled = getNsInside(parent)
    if (recycled) {
      ns = recycled
//#if minDuration && cancelDeferred
      clearTimeout(ns.nsHideTimer)
      ns.nsHideTimer = undefined
//#endif
//#if exit
      stop(ns.nsExit)
      ns.nsExit = undefined
//#endif
    } else {
      ns = makeNs()
      mountNs(ns, parent)
    }
//#else
    const old = getNsInside(parent)
    if (old) removeNsNow(old)
    const ns = makeNs()
    mountNs(ns, parent)
//#endif

//#if showDelay || minDuration
    applyTiming(ns, parent)
//#endif
//#if shuffle
    setNsText(ns, label ?? '')
//#else
    writeText(ns, label || '')
//#endif

    return ns.nsId
  }

  const removeNsNow = (ns: INSElement): void => {
//#if detached
    const host = ns.parentElement
    if (host) {
//#else
    const host = ns.parentElement as HTMLElement
//#endif
      host.classList.remove(ClassNames.nsHost)
//#if a11y
      host.removeAttribute('aria-busy')
//#endif
//#if showDelay
      host.style.removeProperty('--ns-show-delay')
//#endif
//#if detached
    }
//#endif
    ns.remove()
  }

//#if exit
  const leaveNs = (ns: INSElement): void => {
//#if detached
    const host = ns.parentElement
//#else
    const host = ns.parentElement as HTMLElement
//#endif
//#if detached && (animateFallback || reducedJs)
    if (!canAnimate() || !host) {
      removeNsNow(ns)
      return
    }
//#elif detached
    if (!host) {
      removeNsNow(ns)
      return
    }
//#elif animateFallback || reducedJs
    if (!canAnimate()) {
      removeNsNow(ns)
      return
    }
//#endif
    const exit = [
      ...play(pairOf(ns), EXIT, 'ease-in'),
      ...play([host], [{ opacity: 0 }], 'ease-in', '::before'),
    ]
    ns.nsExit = exit
    void settle(exit).then(() => {
//#if recycle
      if (ns.nsExit !== exit) return
//#endif
      ns.nsExit = undefined
      removeNsNow(ns)
      stop(exit)
    })
  }
//#endif

//#if !emptyHide && !exit && !showDelay && !minDuration
  const removeNs = removeNsNow as (ns: INSElement | null) => void
//#else
//#if emptyHide
  const removeNs = (ns?: INSElement | null): void => {
//#if pendingGuard && (minDuration || exit)
    if (!ns || isLeaving(ns)) return
//#else
    if (!ns) return
//#endif
//#else
  const removeNs = (ns: any): void => {
//#if pendingGuard && (minDuration || exit)
    if (isLeaving(ns)) return
//#endif
//#endif

//#if showDelay && minDuration
    const showDelay = ns.nsShowDelay ?? 0
    const visibleFor = performance.now() - ((ns.nsShownAt ?? 0) + showDelay)
    const stillHidden = showDelay > 0 && visibleFor < 0
    const wait = (ns.nsMinDuration ?? 0) - visibleFor

    if (stillHidden) {
      removeNsNow(ns)
    } else if (wait > 0) {
      ns.nsHideTimer = setTimeout(() => {
        ns.nsHideTimer = undefined
        leaveNs(ns)
      }, wait)
    } else {
      leaveNs(ns)
    }
//#elif showDelay
//#if exit
    if (performance.now() - (ns.nsShownAt ?? 0) < (ns.nsShowDelay ?? 0)) {
      removeNsNow(ns)
    } else {
      leaveNs(ns)
    }
//#else
    leaveNs(ns)
//#endif
//#elif minDuration
    const wait =
      (ns.nsMinDuration ?? 0) - (performance.now() - (ns.nsShownAt ?? 0))

    if (wait > 0) {
      ns.nsHideTimer = setTimeout(() => {
        ns.nsHideTimer = undefined
        leaveNs(ns)
      }, wait)
    } else {
      leaveNs(ns)
    }
//#else
    leaveNs(ns)
//#endif
  }
//#endif

  const findNs = (id: int): INSElement | null =>
    getAllNs().find((x) => x.nsId === id) ?? null

//#if hideAll && hideOldest
  const hide = (id?: int | '*'): void => {
    const selectAll = id === '*'

    if (selectAll) {
      getAllNs().forEach(removeNs)
    } else if (typeof id === 'number') {
      removeNs(findNs(id))
    } else {
      removeNs(peekNsQueue())
    }
  }
//#elif hideAll
  const hide = (id?: int | '*'): void => {
    if (id === '*') {
      getAllNs().forEach(removeNs)
    } else {
      removeNs(findNs(id as int))
    }
  }
//#elif hideOldest
  const hide = (id?: int | '*'): void => {
    removeNs(typeof id === 'number' ? findNs(id) : peekNsQueue())
  }
//#else
  const hide = (id?: int | '*'): void => removeNs(findNs(id as int))
//#endif

//#if staleStyle
  const injectStyle = (): HTMLStyleElement =>
    parseHtml(`<style id="ns">${style}</style>`) as HTMLStyleElement

  const ensureStyle = (): void => {
    const existing = first(doc(), '#ns') as HTMLStyleElement | null
    const fresh = injectStyle()

    if (!existing) {
      doc().head.append(fresh)
      return
    }

    if (existing.textContent !== fresh.textContent) {
      existing.replaceWith(fresh)
    }
  }
//#else
  const ensureStyle = (): void => {
    if (!first(doc(), '#ns')) {
      doc().head.append(parseHtml(`<style id="ns">${style}</style>`))
    }
  }
//#endif

//#if jobs
  const runJobs = async (
    jobs: readonly NsLabeledJob<unknown>[],
    inside?: ElementRef,
  ): Promise<unknown[]> => {
//#if emptyJobs
    if (jobs.length === 0) return []

//#endif
    const results: unknown[] = []
    let id: int | null = null

    try {
      for (const [label, job] of jobs) {
        id = showPlain(label, inside)
        results.push(await job())
      }
    } finally {
      if (id !== null) hide(id)
    }

    return results
  }

  const show = ((input?: NsShowInput, inside?: ElementRef) => {
    if (isLabeledJob(input)) {
      return runJobs([input], inside).then((results) => results[0])
    }
    if (Array.isArray(input)) {
      return runJobs(input as readonly NsLabeledJob<unknown>[], inside)
    }
    return showPlain(input as NsLabel, inside)
  }) as INanosplash['show']
//#else
  const show = showPlain as INanosplash['show']
//#endif

  return {
    show,
    hide,
//#if version
    version,
//#endif
//#if !version
  } as INanosplash
//#else
  }
//#endif
}
