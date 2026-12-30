# Changelog

All notable changes to Nanosplash are documented here.

## [5.2.1] — 2026-12-30

### Fixed

- **The spinner is smooth again in Firefox on Windows.** Since 5.2.0, the outer edge of the ring could look chopped there while it turned. The ring touched the border of its drawing area, and Firefox on Windows does not smooth that border. The ring now has a little room around it.

**Who is affected:** in Firefox on Windows, pages where the shadow of the splash is off, as with `--ns-shadow-color: transparent`. With the default shadow, the edge was already smooth. In every browser, the ring is now 1% bigger and the text stands 1 px further to the right, at the normal size.

## [5.2.0] — 2026-12-30

### Added

- **`--ns-ring-color` sets the color of the ring by itself.** The default is 18% of `--ns-color`. Your color is used as written, and `transparent` removes the ring. See the [theming section](./docs.md#the-ring).

### Changed

- **The spinner now looks like the logo.** An arc turns on a full, light ring. The arc is thicker than before: 3.6 px instead of 2.8 px at the normal size. To get rid of the ring, set `--ns-ring-color: transparent`.
- **It moves more smoothly.** The old arc jumped between two speeds, twice in every loop. The new one makes one even turn a second, and grows and shrinks softly. It also keeps turning in Chrome while the page is busy; only its length stands still then.
- **Reduced motion:** one turn takes 12 seconds.
- **Size:** the npm bundles are 1.4 kB gzipped, about 70 bytes more than before.
- **README:** the logo moves like the spinner. With reduced motion it stands still.
- **README:** the code on the feature cards is set in JetBrains Mono, and looks the same on every device.

**Who is affected:** everyone sees the new spinner. If your own CSS selects `.ns svg`, check it: the `svg` now stands inside an `i` element, which does the turning.

## [5.1.0] — 2026-12-29

### Added

- **The splash works with Tailwind's `dark` class.** A `dark` or `light` class on any parent element now picks the dark or light defaults, whatever the system setting is. `data-theme` on the root element and your own `--ns-*` values still win. Inside both classes, dark wins, as in Tailwind.

**Who is affected:** pages with a `dark` or `light` class on a parent of the splash. Without one, nothing changes. If your app only adds and removes `dark`, its light mode has no class, and the splash still follows the system there. Add [one line of CSS](./README.md#apps-that-only-add-and-remove-dark) to make it light.

## [5.0.5] — 2026-12-29

Only the README changed. The code is the same as in 5.0.4.

### Changed

- **README:** all badges at the top now have the same round style.

## [5.0.4] — 2026-12-27

Only the README and the docs page changed. The code is the same as in 5.0.3.

### Changed

- **New logo:** it replaces the plain-text title in the README, and its symbol is the new icon of the docs page and stands in the top bar there.

## [5.0.3] — 2026-12-27

`require('nanosplash')` now works in Node. The code in the bundles is the same as in 5.0.2, apart from the version.

**Who is affected:** everyone who loads the package with `require()` in Node, or bundles such a call with esbuild or webpack, and TypeScript projects with `"moduleResolution": "node16"` or `"nodenext"`. If you use `import` without those TypeScript settings, or the CDN script, nothing changes for you.

### Fixed

- **`require('nanosplash')` failed in Node, and `useNs` was missing.** The package is `"type": "module"`, so Node read the CommonJS file as an ES module. It threw `exports is not defined in ES module scope`, or `ERR_REQUIRE_ESM` in older versions of Node; in `node -e` it gave an empty object. Bundles made with esbuild or webpack got no `useNs` either. A `package.json` in `dist/cjs` now marks the file as CommonJS. Its path is the same as before.
- **Types with `node16` and `nodenext`:** the container argument and the splash id were silently `any`. They are now checked, so TypeScript may report mistakes that it missed before. CommonJS files get their own declarations, which need TypeScript 5.3 or later.

## [5.0.2] — 2026-12-27

Only the README changed. The code is the same as in 5.0.1.

### Changed

- **README:** the feature cards stand one to a row on a phone and two to a row on a big screen, and the badges are in color again.

## [5.0.1] — 2026-12-26

### Changed

- **The default text and spinner color in light mode is now neutral black, `#0a0a0a`.** It was `DarkSlateGray`, which has a green tint. Dark mode is unchanged. To keep the old color, set `--ns-color: DarkSlateGray`.

## [5.0.0] — 2026-12-19

Half the size: the CDN file is 1.3 kB gzipped instead of 2.7 kB, and the npm bundles shrink as much. The API, the `--ns-*` properties, the timing options and the accessibility attributes are unchanged. ([#80](https://github.com/isakhauge/nanosplash/issues/80))

### Breaking

- **Minimum browsers are now Chrome and Edge 125, Firefox 127 and Safari 17.5.**
- **The host class `nsh` and the `--ns-show-delay` property are gone.** A container with a splash only gets `aria-busy="true"`; style it with `[aria-busy='true']`.
- **The inner elements changed.** The classes `nss` and `nst` no longer exist, and the `<style>` element is inside the splash instead of in `<head>`.
- **The `--ns-*` defaults can no longer be read from `:root`.** Setting them works as before.
- **Two copies of Nanosplash on one page no longer cooperate.**

### Changed

- **Label changes:** the new label is written at once, and spinner and label rise into place together. The old pair no longer moves out first.
- **Hide:** the whole splash fades out as one layer.
- **Spinner:** a growing arc on a fixed circle, with a simpler rhythm. It still never rotates. Under `prefers-reduced-motion` it runs six times slower instead of showing a fixed arc.
- **Labels** stop at 40rem, or 80% of the width minus the spinner, in every container, and have one shadow instead of two.
- The CDN script no longer contains the code for `showDelay` and `minDuration`, which it never offered a way to set.
- The build fails when a bundle passes its size limit.

### Fixed

- `show()` and `hide('*')` no longer throw when the page has its own `.ns` element. Nanosplash now leaves such elements alone.
- A container that has its own `position` keeps it while a splash is shown.
- The documentation promised a global `useNs` from the CDN script. The script exposes `window.ns`.

## [4.2.2] — 2026-12-19

### Fixed

- **Background no longer blinks in dark mode on pages that use their own `--bg`.** The host class `.nsh` declared private aliases with generic names (`--bg`, `--color`, `--size`, `--font`, `--weight`, `--blur` and others) on the page's own element, so they overrode page variables of the same name while a splash was up. A `body` painted with `var(--bg)` turned translucent on mount and snapped back on removal. The aliases are gone: the stylesheet uses the public `--ns-*` properties directly, and the one computed value is now `--ns-rel-size`. ([#62](https://github.com/isakhauge/nanosplash/issues/62))

## [4.2.1] — 2026-12-19

### Changed

- **Dev dependencies upgraded to latest**, including Vite+ 1.11, Vitest 5.1, TypeScript 7.1 and jsdom 31. The published bundles are rebuilt with the new toolchain; the library source and its behavior are unchanged. `bun audit` now reports no vulnerabilities.
- `docs/index.html` shows the current version; it still said 4.1.2. The label is now filled in from `package.json` at build time.

## [4.2.0] — 2026-12-17

### Changed

- **Pan-and-fade shuffle for label changes.** A label change now moves the spinner and label as one pair, in sequence: the current pair pans up 13 px while fading out, then the pair with the new label rises 13 px from below into place while fading in (300 ms each). The spinner element is kept, so its arc never restarts. Label changes made mid-shuffle coalesce to the latest one. The 4.1.5 text-only rise and width slide are gone: the pair re-centers while it is invisible. Changing to or from no label shuffles too. The empty text slot is now kept and hidden with `.nst:empty` rather than removed.
- **Animated hide.** A visible splash pans its pair up and out while the overlay fades (300 ms), then is removed. It counts as pending removal meanwhile, and a re-`show()` cancels the exit. Removal stays instant within `showDelay`, under `prefers-reduced-motion`, and where the Web Animations API is unavailable. +~250 B gzipped.

4.1.6 is listed here but was never published to npm; its spinner fix ships in 4.2.0.

## [4.1.6] — 2026-12-17

### Fixed

- **Spinner wobble on Windows, for real this time.** The 4.1.4 fix (`will-change`, `backface-visibility`, explicit `transform-origin`) had no measurable effect: at DPR 1.25 the ring's center still traced a ~0.2 device-px circle once per turn, with or without `drop-shadow` and even when the spinner was snapped to whole device pixels. The drift comes from Chromium rotating the spinner's composited layer as a bitmap, off its true pivot. The spinner no longer rotates at all: the `<svg>` now holds a fixed eight-lap circular `<path>`, and only its stroke dash moves along it (`nsDash`, 6 s, four 1.5 s grow/shrink breaths, each moving the collapse point 270°, as before). With no transform there is no pivot to drift, on any browser, OS or DPR. `nsRotate`, `will-change` and `backface-visibility` are gone. Reduced motion shows a fixed arc gliding one lap per 6 s (`nsSpin`), also without rotation. `assets/demo.svg` and `docs/index.html` updated to match. +55 B gzipped. ([#52](https://github.com/isakhauge/nanosplash/issues/52))

## [4.1.5] — 2026-09-13

### Added

- **Smooth label changes.** Updating the label of a live splash (recycling, or each step of a labeled-jobs sequence) no longer replaces the text element. The old text disappears, the new text fades in rising 10px, and the label's width animates between the old and new value, all over 300 ms, so the centered spinner glides to its new position instead of jumping. The label may overflow while its box is still growing, so no ellipsis flashes mid-slide; clipping and ellipsis at `max-width` apply again once the slide ends. Unchanged labels do not re-animate, the change ignores `showDelay` (which previously hid the label again on every change), and everything is instant under `prefers-reduced-motion`. Uses the Web Animations API; falls back to an instant swap where it is unavailable.

### Fixed

- **Spinner is now always to the left of the label.** `makeNs` rendered the text element before the spinner, and every label update re-inserted the text as the first child, so the spinner sat to the right. The spinner is now rendered first and new labels are appended after it, including when a splash is recycled. Covered by a new test.
- **`license` declared in `package.json`.** The npm registry had no license for nanosplash, so license badges showed "missing". Declared as MIT, matching `LICENSE`.
- **Label width follows the host.** `.nst` had a flat `max-width: 80dvw`, so a splash scoped to a narrow container could overflow it. It is now `calc(80% - var(--relSize))`: 80% of the `.ns` host minus the spinner beside it. Fullscreen splashes (`body.nsh > .ns .nst`) get a fixed cap of `min(40rem, 80dvw)` instead.

### Changed

- **README rewritten to convert visitors.** Restores what the 4.1.4 trim removed and more: npm version, weekly downloads, gzipped size, CI, coverage, TypeScript and license badges; a "Why Nanosplash" list; install (npm + CDN); quick start with the import line; usage sections for scoped splashes, labeled jobs, hide and anti-flicker timing; a theming table of every `--ns-*` property; accessibility notes; an API-at-a-glance table; module formats; contributing and license. Size claim is now a measured ~2.6 kB gzipped. `docs.md` remains the full reference.
- **Animated demo hero.** New `assets/demo.svg` (hand-built, ~4 kB, no scripts or external references) mirrors the real spinner geometry and `nsDash`/`nsRotate` timing over a mock page, steps through four labels with the library's per-label `nsAscend` entrance, and has a `prefers-reduced-motion` fallback. Replaces the static feature grid in the README.
- README badges: npm version and downloads use default colors, the license badge reads the repo's `LICENSE`, and the size badge comes from bundlejs (bundlephobia rate-limits shields.io).
- `docs/index.html` rebuilt with the fixes above.

## [4.1.4] — 2026-09-03

### Fixed

- **Spinner wobble in Chrome on Windows.** The rotating spinner `<svg>` inherited an integer-snapped compositing layer from its filtered (`drop-shadow`) ancestor. On fractional-DPR displays (e.g. Windows 125%/150% scaling), the unsnapped rotation origin flipped between neighboring snapped pixels each frame, causing a visible oscillating wobble in Chromium. The spinner now gets its own compositing layer with an explicit center transform-origin, decoupling it from the ancestor's snapped bounds. ([#52](https://github.com/isakhauge/nanosplash/issues/52))

### Changed

- **README simplified.** Trimmed to title, badges, feature-grid image, install/usage snippets, and links to the live demo and full docs — all timing/accessibility/theming detail already lived in `docs.md`. `docs.md` gained an Installation section (npm + CDN).

## [4.1.3] — 2026-08-30

### Added

- **Theme-aware splash styling.** Nanosplash now ships light and dark defaults itself: `--ns-bg`, `--ns-color`, and the new public `--ns-shadow-color` follow `prefers-color-scheme`, with a `data-theme="light|dark"` root-attribute override. All defaults are declared at zero specificity via `:where()`, so any consumer override still wins.
- White glow shadow in dark mode (`rgba(255, 255, 255, 0.35)`); text shadow and drop-shadow filters now derive from `var(--ns-shadow-color)`.

### Fixed

- `backdrop-filter` no longer disappears from production builds: the handwritten `-webkit-backdrop-filter` declaration made lightningcss dedupe the prefixed pair last-wins and drop the standard property. A single standard declaration now auto-prefixes correctly.

### Changed

- Docs/demo build pipeline: the demo page source lives in `docs/index.template.html`; `bun run build:docs` builds a dedicated IIFE bundle (exposing the `useNs` factory) and inlines it into a fully self-contained `docs/index.html` via `scripts/build-docs.ts` (TypeScript, run with Bun).
- `tsconfig.json` now includes `tests/` and `types/`, so IDEs resolve `@/` path aliases in spec files.
- npm tarball no longer ships the demo-only bundle (`dist/docs/`) — only `dist/es`, `dist/cjs`, and `dist/iife`.
- Dropped unused `postcss`/`cssnano` dependencies and vite plugin config.

## [4.1.2] — 2026-08-30

### Fixed

- **Scroll jump on full-page splash.** Showing a full-page splash made `body` itself `position: fixed`, collapsing the document's scrollable height and snapping `window.scrollY` to 0. Now only the overlay pieces (the `::before` backdrop and `.ns` element) are pinned to the viewport; the page's layout and scroll position are never touched.
- Removed the now-unnecessary `--ns-top` custom property and the JS that read/wrote it on every `show()` (small bundle-size win).

### Added

- **Interactive demo page** (`docs/index.html`): exercises every feature — show/hide, scoped containers, labeled jobs, anti-flicker timing, theming, accessibility — against the real, freshly built library. Self-contained, no build step, works opened locally or hosted; linked from the README.

## [4.1.1] and earlier

See the [GitHub releases](https://github.com/isakhauge/nanosplash/releases).

[4.2.1]: https://github.com/isakhauge/nanosplash/compare/v4.2.0...v4.2.1
[4.2.0]: https://github.com/isakhauge/nanosplash/compare/v4.1.5...v4.2.0
[4.1.6]: https://github.com/isakhauge/nanosplash/compare/v4.1.5...v4.1.6
[4.1.5]: https://github.com/isakhauge/nanosplash/compare/v4.1.4...v4.1.5
[4.1.4]: https://github.com/isakhauge/nanosplash/compare/v4.1.3...v4.1.4
[4.1.3]: https://github.com/isakhauge/nanosplash/compare/v4.1.1...v4.1.3
[4.1.2]: https://github.com/isakhauge/nanosplash/commit/b9d9f8a
