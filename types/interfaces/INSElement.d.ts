import type { int } from '../semantic/number'

export interface INSElement extends HTMLDivElement {
  nsId: int
  /** `performance.now()` timestamp of the last `show()` call targeting this element. */
  nsShownAt?: number
  /** Milliseconds the splash stays invisible after `show()` (anti-flicker). */
  nsShowDelay?: int
  /** Minimum milliseconds the splash stays visible once shown (anti-flicker). */
  nsMinDuration?: int
  /** Pending deferred-removal timer, set while a `hide()` waits out `minDuration`. */
  nsHideTimer?: ReturnType<typeof setTimeout>
  /** Running exit animations, set while a `hide()` animates the splash out. */
  nsExit?: Animation[]
  /** Latest requested label (`''` for none); unset until the first label is written. */
  nsLabel?: string
  /** Whether a label shuffle (exit, then enter) is in progress. */
  nsShuffling?: boolean
}
