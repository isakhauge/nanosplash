//#if arc
/*
 * Spinner arc. The circle path never moves: there is no rotate() anywhere,
 * so no rotation pivot can drift off-center at fractional DPRs (#52).
 * Instead the dash itself travels along a fixed eight-lap path (see makeNs).
 * Circumference C = 2π·20 ≈ 125.66. Each 1.5s breath grows the arc 1→90
 * and shrinks it back while its tail advances 1.75C, so the collapse point
 * moves 270° per breath, as in the classic rotate+dash spinner. Four breaths
 * advance exactly 7C, so the 6s cycle ends where it began and loops
 * seamlessly. The 1100 gap is longer than the ~1005-long path, so only one
 * dash is ever drawn.
 */
@keyframes nsDash {
  0% {
    stroke-dasharray: 1, 1100;
    stroke-dashoffset: 0;
  }
  12.5% {
    stroke-dasharray: 90, 1100;
    stroke-dashoffset: -65.46;
  }
  25% {
    stroke-dasharray: 1, 1100;
    stroke-dashoffset: -219.91;
  }
  37.5% {
    stroke-dasharray: 90, 1100;
    stroke-dashoffset: -285.37;
  }
  50% {
    stroke-dasharray: 1, 1100;
    stroke-dashoffset: -439.82;
  }
  62.5% {
    stroke-dasharray: 90, 1100;
    stroke-dashoffset: -505.28;
  }
  75% {
    stroke-dasharray: 1, 1100;
    stroke-dashoffset: -659.73;
  }
  87.5% {
    stroke-dasharray: 90, 1100;
    stroke-dashoffset: -725.19;
  }
  100% {
    stroke-dasharray: 1, 1100;
    stroke-dashoffset: -879.65;
  }
}

//#else
@keyframes nsPulse {
  to {
    opacity: 0.3;
  }
}
//#endif
/* Reduced motion: a fixed arc gliding one lap, still without rotation */
//#if arc && reducedCss
@keyframes nsSpin {
  to {
    stroke-dashoffset: -125.66;
  }
}
//#endif

//#if enter || showDelay
@keyframes nsFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
//#endif

//#if enter
@keyframes nsAscend {
  from {
    opacity: 0;
    transform: translateY(13px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
//#endif

/*
 * Public theming defaults.
 *
 * Theme by overriding the `--ns-*` custom properties, e.g.
 *   :root { --ns-color: tomato; --ns-size: 24px; }
 * or per container:
 *   #my-panel { --ns-bg: rgba(0, 0, 0, 0.8); }
 *
 * :where() keeps specificity at zero, so any user rule wins
 * regardless of stylesheet load order.
 */
:where(:root) {
  --ns-color: DarkSlateGray;
  --ns-size: 20px;
  --ns-font: 'Inter', 'Helvetica', 'Arial';
  --ns-weight: 400;
  --ns-bg: rgba(255, 255, 255, 0.9);
  --ns-z-index: 9999999999;
//#if blur
  --ns-blur: blur(5px);
//#endif
//#if shadow
  --ns-shadow-color: rgba(0, 0, 0, 0.25);
//#endif
//#if showDelayDefault
  --ns-show-delay: 0s;
//#endif
}

/*
 * Dark scheme defaults.
 *
 * Follows the OS preference, with an explicit `data-theme` attribute on the
 * root element taking precedence: `data-theme="light"` opts out of the dark
 * defaults, `data-theme="dark"` forces them regardless of OS preference.
 * :where() keeps these at zero specificity as well, so any user override of
 * `--ns-bg`/`--ns-color` still wins.
 */
//#if darkOS
@media (prefers-color-scheme: dark) {
//#if darkAttr
  :where(:root:not([data-theme='light'])) {
//#else
  :where(:root) {
//#endif
    --ns-color: #fafafa;
    --ns-bg: rgba(9, 9, 11, 0.85);
//#if shadow
    --ns-shadow-color: rgba(255, 255, 255, 0.35);
//#endif
  }
}
//#endif
//#if darkAttr
:where(:root[data-theme='dark']) {
  --ns-color: #fafafa;
  --ns-bg: rgba(9, 9, 11, 0.85);
//#if shadow
  --ns-shadow-color: rgba(255, 255, 255, 0.35);
//#endif
}

//#endif
/* Nanosplash host */
.nsh {
  /*
   * The host is the page's own element, often `body`: any property set here
   * is inherited by page content. Keep every name `--ns-` prefixed so it
   * cannot override a variable of the page (#62).
   */
  --ns-rel-size: calc(var(--ns-size) * 0.9);

  position: relative;
  z-index: var(--ns-z-index);
  &::before {
//#if enter
    animation: nsFade 0.2s linear backwards;
//#elif showDelay
    animation: nsFade 0s backwards;
//#endif
//#if showDelay
    animation-delay: var(--ns-show-delay);
//#endif
    width: 100%;
    height: 100%;
    /* Pin the full-size overlay to the host */
    bottom: 0;
    right: 0;
    position: absolute;
    content: '';
    background-color: var(--ns-bg);
//#if blur
    backdrop-filter: var(--ns-blur);
//#endif
    z-index: calc(var(--ns-z-index) + 1);
//#if radius
    border-radius: inherit; /* Inherit border radius from parent */
//#endif
  }
}

/*
 * When the host is the document body, pin the overlay pieces to the
 * viewport instead of the document. Making `body` itself `position: fixed`
 * (the previous approach) removes it from normal flow, which collapses the
 * document's scrollable height and snaps `window.scrollY` to 0 the instant
 * the splash appears. Fixing only the overlay avoids touching body's layout
 * or the page's scroll position at all.
 */
body.nsh::before,
body.nsh > .ns {
  position: fixed;
  inset: 0;
}

/* Nanosplash main element */
.ns {
  width: 100%;
  height: 100%;
  /* Pin the full-size overlay to the host */
  bottom: 0;
  right: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  position: absolute;
  z-index: calc(var(--ns-z-index) + 2);
//#if enter
  animation: nsFade 2s backwards;
//#elif showDelay
  animation: nsFade 0s backwards;
//#endif
//#if showDelay
  animation-delay: var(--ns-show-delay);
//#endif
  gap: var(--ns-rel-size);
}

/* Nanosplash text */
.nst {
  color: var(--ns-color);
  font-size: var(--ns-size);
  font-family: var(--ns-font), sans-serif;
  font-weight: var(--ns-weight);
//#if truncate
  /* 80% of the .ns host, minus the spinner beside it */
  max-width: calc(80% - var(--ns-rel-size));
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
//#endif
//#if shadow
  text-shadow: 0 0 0.06rem var(--ns-shadow-color);
//#endif
//#if shadow
  filter: drop-shadow(0 0 0.07rem var(--ns-shadow-color));
//#endif
//#if enter
  animation: nsAscend 0.5s backwards;
//#endif
//#if showDelay && enter
  animation-delay: var(--ns-show-delay);
//#endif
}

/* No label: hide the empty slot so the flex gap cannot push the spinner off-center */
//#if emptySlot
.nst:empty {
  display: none;
}
//#endif

/* Fullscreen: cap the label at a fixed width, but never wider than the viewport */
//#if truncate && bodyLabelWidth
body.nsh > .ns .nst {
  max-width: min(40rem, 80dvw);
}
//#endif

/* Nanosplash spinner */
.nss {
  display: block;
  width: var(--ns-rel-size);
  height: var(--ns-rel-size);
//#if enter
  animation: nsAscend 0.5s backwards;
//#endif
//#if showDelay && enter
  animation-delay: var(--ns-show-delay);
//#endif
//#if shadow
  filter: drop-shadow(0 0 0.07rem var(--ns-shadow-color));
//#endif
//#if arc
  & > svg {
    display: block;
    width: inherit;
    height: inherit;
    stroke-width: 8;
  }
  & .path {
    fill: none;
    stroke: var(--ns-color);
    stroke-linecap: round;
    stroke-dasharray: 1, 1100;
    animation: nsDash 6s ease-in-out infinite;
  }
//#else
  border-radius: 50%;
  background: var(--ns-color);
  animation: nsPulse 1s infinite alternate;
//#endif
}

/* Reduced motion: no fades or ascends; a fixed arc glides slowly around */
//#if reducedCss
@media (prefers-reduced-motion: reduce) {
//#if enter || !arc
  .ns,
  .nst,
  .nss,
  .nsh::before {
    animation-duration: 0s;
  }
//#endif
//#if arc
  .nss .path {
    animation: nsSpin 6s linear infinite;
    stroke-dasharray: 90, 1100;
  }
//#endif
}
//#endif
