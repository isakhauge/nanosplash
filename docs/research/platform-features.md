# Which platform features can replace shipped code?

Research for [issue 65](https://github.com/isakhauge/nanosplash/issues/65), part of [the size map](https://github.com/isakhauge/nanosplash/issues/64). Status as of 2026-12-19.

## Answer

Platform features help, but they do not reach the budget. The largest saving comes from replacing the SVG and its keyframes with a conic gradient and a mask (about 240 B gzipped), and that only works if a wobble-free way to animate it exists. Merging the overlay into the splash element saves about 60 B, and every other feature in the table saves at most 26 B on its own. Putting all the usable ones together, including the gradient ring, gave an IIFE of 2,227 B against a budget of 1,348 B. The rest has to come from simpler behaviour and simpler code.

Three of the listed features are **not** Widely Available yet: `@property` (expected 2027-01-09), `@starting-style` with `transition-behavior` (2027-02-06) and popover (2027-07-27).

## Verdict table

"Newly" is the date the feature reached every core browser; "Widely" is 30 months later. Gzip figures are the change in the whole IIFE bundle when only that change is made. They overlap and do not add up.

| Feature | Newly | Widely | Replaces | Main behaviour difference | IIFE gzip | Usable |
| --- | --- | --- | --- | --- | --- | --- |
| [Conic gradient][wf-conic] with [mask][wf-masks] | 2020-11-17 / 2023-12-07 | 2023-05-17 / 2026-06-07 | SVG path, `nsDash` | Different look; rotating it may bring back #52 | -246 B | Yes, if #67 finds a safe animation |
| [Animating pseudo-elements][wf-waapi] | 2020-09-16 | 2023-03-16 | Already used for `::before` | Merging the overlay into `.ns` removes the need | -60 B (merge) | Yes, but better avoided |
| [`Array.fromAsync()`][wf-fromasync] | 2024-01-25 | 2026-07-25 | The loop in `runJobs` | First label appears a microtask later | -26 B | Yes, with that caveat |
| [Constructable stylesheets][wf-css] | 2023-03-27 | 2025-09-27 | `injectStyle`, `ensureStyle` | No `<style id="ns">`; wins ties against page rules | -22 B | Yes, but a plain style tag saves more |
| [`inset`][wf-logical] | 2021-09-20 | 2024-03-20 | `width`, `height`, `bottom`, `right` | None for the overlay | -22 B | Yes |
| [`prepend()`][wf-dom] | 2018-04-30 | 2020-10-30 | Branch in `mountNs` | None for element children | -20 B | Yes |
| [ARIA reflection][wf-aria] | 2023-10-24 | 2026-04-24 | `setAttribute` calls | None; the attributes are still written | -15 B | Yes |
| [`light-dark()`][wf-ld] | 2024-05-13 | 2026-11-13 | Two dark theme blocks | Resolves where the colour is used | +6 B (-6 B after merging the overlay) | Yes, but no real gain |
| [`finish` event][wf-waapi] | 2020-09-16 | 2023-03-16 | `settle` in `leaveNs` | Does not fire after `cancel()` | -5 B | Yes |
| [`getAnimations()`][wf-waapi] | 2020-09-16 | 2023-03-16 | `nsExit` bookkeeping | Returns page animations and the endless spinner | Not measured | Only on one element, without `subtree` |
| [CSS nesting][wf-nesting] | 2023-12-11 | 2026-06-11 | Repeated selectors | `&` cannot stand for a pseudo-element | +6 B | Yes, but no gain |
| [`:has()`][wf-has] | 2023-12-19 | 2026-06-19 | Adding and removing `.nsh` | The host class is documented | Not measured | No, unless the docs change |
| [`@property`][wf-prop] | 2024-07-09 | 2027-01-09 | Would animate a gradient angle | No animation in Firefox 127 | Not measured | Not yet |
| [`@starting-style`][wf-ss] | 2024-08-06 | 2027-02-06 | Entry keyframes | No entry animation in Firefox 127 and 128 | Not measured | Not yet |
| [`transition-behavior`][wf-tb] | 2024-08-06 | 2027-02-06 | JavaScript removal after hiding | Firefox cannot transition `display` at all | Not measured | No |
| [Popover and the top layer][wf-popover] | 2025-01-27 | 2027-07-27 | `z-index` rules | Ignores `--ns-z-index`; cannot cover one container | Not measured | No |

`prepend()` is listed with the release dates of its own [compatibility record][bcd], because web-features only dates the DOM feature as a whole.

## How this was checked

- **Status.** Dates come from [`web-features` 3.51.0](https://www.npmjs.com/package/web-features/v/3.51.0) and [`@mdn/browser-compat-data` 8.1.14][bcd], and five were cross-checked with the [webstatus.dev API](https://api.webstatus.dev/v1/features/light-dark). Where no "Widely" date is published yet, the date above is computed here as the "Newly" date plus 30 months. The [Baseline definition][baseline] also requires the feature to predate the latest Firefox ESR.
- **Size.** Each change was made to a scratch copy of the 4.2.2 source, built with the project's own Vite+ configuration and measured with Node `zlib.gzipSync` at level 9. The unchanged build gave 2,870 B (ESM), 2,696 B (CJS) and 2,696 B (IIFE), matching the map. Variants were not run through the test suite, so read the numbers as estimates of what is possible.
- **Behaviour.** Statements marked "checked in Chromium" were run in headless Chromium 153. Firefox and Safari were not tested. What older browsers would show without a feature is inferred from the specifications.
- **Browser floor.** Going by release dates in the [compatibility data][bcd], the newest versions at least 30 months old are Chrome and Edge 126, Firefox 127 and Safari 17.5.

## The build target comes first

Vite's default target is fixed per major release. For this major it is Chrome 111, Firefox 114 and Safari 16.4 ([Vite documentation][vite]), which is older than the floor above. Lightning CSS then [rewrites newer syntax][lightning] for those browsers. This has three effects on the current build:

- `light-dark()` becomes `--lightningcss-light` and `--lightningcss-dark` variables plus a media query. With the default target the `light-dark()` variant made the IIFE **59 B larger**.
- Nesting is flattened, so nested source never reaches users today.
- `mask` gains a `-webkit-mask` copy.

Any prototype that uses these features must set `build.target` or `build.cssTarget` to the real floor. The setting alone costs 6 B, because nested output compresses slightly worse here.

`-webkit-backdrop-filter` has to stay. Unprefixed [`backdrop-filter`][wf-bf] only arrived in Safari 18, on 2024-09-16, and becomes Widely Available on 2027-03-16. With the raised target, Lightning CSS still emitted both forms.

## Findings per feature

### `light-dark()`

The function picks a colour from the colour scheme of the element that uses it ([CSS Color 5][spec-ld]). [`color-scheme`][spec-cs] can be set on any element, so Nanosplash can set it on its own nodes and leave the host alone:

```css
:where(:root) { --ns-bg: light-dark(#ffffffe6, #09090bd9); }
.ns { color-scheme: light dark; }
:root[data-theme='light'] .ns { color-scheme: light; }
:root[data-theme='dark'] .ns { color-scheme: dark; }
```

An unregistered custom property keeps the function unresolved, so a default on `:root` resolves at `.ns`. All 18 combinations of OS scheme, `data-theme` and page `color-scheme` gave the theme that the documented rules call for, for both `.ns` and the host's `::before`, and the host's own `color-scheme` and text colour did not change (checked in Chromium).

Never set `color-scheme` on `:root` or on the host, because that would change how the page renders.

There is one difference: page CSS that reads `--ns-bg` itself would now resolve it against its own `color-scheme`.

The gain is small because gzip already removes most of the repeated dark block. Deleting the dark theme entirely saves only 67 B, which is the ceiling for any rewrite of it. With a separate `::before` it saves nothing beyond the 6 B that the raised build target costs. Once the overlay is merged into `.ns`, it saves a further 6 B in total, with that cost included.

### `@starting-style` and `transition-behavior: allow-discrete`

[`@starting-style`][spec-ss] gives a new element a style to transition from, so it could replace `nsFade` and `nsAscend`. It misses the agreed minimum by seven weeks. The gap is Firefox 127 and 128, where the splash would simply appear without an entry animation. If the new version ships after 2027-02-06 the feature qualifies.

`allow-discrete` is a worse fit. The [compatibility data][bcd] marks Firefox's support as partial, because it cannot transition `display`. It also would not remove the node, which `hide()` promises to do, so JavaScript would still have to wait for the end of the animation.

### Popover and the top layer

Besides its date, popover fits the design poorly. An element in the [top layer][spec-top] is drawn above the document regardless of `z-index`, which defeats the documented `--ns-z-index`. Its box is laid out and painted outside its container, so it would need extra positioning code to cover a single panel. My inference is that popover could serve only the fullscreen case and would add a second code path.

`<dialog>` is [Widely Available since 2024-09-14](https://github.com/web-platform-dx/web-features/blob/main/features/dialog.yml), but [`showModal()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) makes the rest of the page inert. Nanosplash is documented as non-blocking.

### CSS nesting

Nesting mostly saves raw bytes, since gzip already handles repeated selectors. The [specification][spec-nest] also says `&` cannot represent pseudo-elements, so rules cannot be nested under a list that contains `.nsh::before`.

### `@property`

A registered angle is what lets a conic gradient animate without a transform, because [registered properties interpolate by their type][spec-prop]. It becomes Widely Available three weeks from now, on 2027-01-09. Until then the gap is Firefox 127, where the ring would be drawn but would jump instead of turning smoothly. `CSS.registerProperty()` has the same dates. This decision matters most, since the gradient ring is the largest saving found.

### `:has()`

`:has(> .ns)` could style the host without a class. However, `docs.md` promises that a host class is added, and JavaScript must still set and clear `aria-busy`. It would also match foreign `.ns` elements.

### Constructable stylesheets

`replaceSync()` and [`adoptedStyleSheets`][spec-adopt] replace the style tag and its stale check. Differences:

- Adopted sheets come after all document sheets in the cascade. Page rules of equal specificity that win today, because their sheet loads later, would lose (checked in Chromium). The zero-specificity defaults are unaffected.
- The sheet applied under `style-src 'none'`, where a `<style>` element was blocked (checked in Chromium; the [CSP specification][spec-csp] does not settle the point clearly).
- A sheet can only be adopted by the document that created it. Doing otherwise throws `NotAllowedError`.
- Two copies of the library would each add a sheet, and neither would replace the other's.

Most of the saving comes from dropping the stale check. Keeping a `<style>` tag without that check saves 36 B, more than the 22 B here. Choose constructable stylesheets for the security policy benefit, not for size.

### `Element.getAnimations()`

The [method][spec-ga] can find a running exit without storing it. Checked in Chromium:

- With `subtree: true` on the host it also returns the page's own animations, so cancelling the result would break the host page.
- With `subtree: true` on `.ns` it returns the endless spinner, whose `finished` promise never resolves.
- A finished animation with `fill: 'forwards'` is still listed.
- The specification's `pseudoElement` option returned nothing in Chromium 153.

It is safe only as `ns.getAnimations()` on an element with a single animation. Keeping a reference to the animation is just as short.

### Animating pseudo-elements

Both CSS animations and `animate()` with `pseudoElement` are Widely Available, and the library already uses them. The better move is to drop the pseudo-element: put the background, blur and border radius on `.ns`, then fade that one element. This saved 60 B, and it makes the hide a single animation. The look changes slightly, because the overlay and the content then fade together.

With one animation, the [`finish` event](https://drafts.csswg.org/web-animations-1/#dom-animation-onfinish) can trigger removal. It did not fire after `cancel()` (checked in Chromium), so a re-show only has to cancel.

### CSS masks with conic gradients

One element with a `conic-gradient()` background and a radial mask draws a ring that follows `--ns-color` and `--ns-size`. It replaces the SVG markup, the path and the nine-step keyframes. Unprefixed `mask` needs Chrome 120, which is inside the floor.

The measured version turns with `rotate`, so it is a size probe and **not** a wobble-free design. [Issue 67](https://github.com/isakhauge/nanosplash/issues/67) must settle how to animate it. The alternative that keeps the current SVG is to split `nsDash` into two short animations, one for length and one for travel, which saved 76 B. That motion is similar but not identical.

## Other features that fit

- **`Array.fromAsync()`** awaits each mapped result before taking the next item ([ECMAScript][spec-fa]), which is the sequence `runJobs` needs. It kept jobs sequential, stopped at the first rejection and returned `[]` for no jobs (checked in Chromium). The first label and job start a microtask after `show()` returns, whereas today they start synchronously. The order "splash first, then work" still holds.
- **ARIA reflection** (`role`, `ariaLive`, `ariaBusy`) writes the same attributes; setting `ariaBusy` to `null` removes it (checked in Chromium).
- **`:scope > .ns`** in `querySelector` ([Widely Available since 2022-07-15](https://github.com/web-platform-dx/web-features/blob/main/features/scope-pseudo.yml)) replaces the search in `getNsInside` and saves 9 B.
- **Dropping the guards** for a missing `matchMedia` or `animate` saves 24 B. Both exist in every supported browser, but `docs.md` promises an instant swap without the Web Animations API, and jsdom lacks them. Issue 69 decides this.

Not available yet, so not worth prototyping: [`@scope`](https://github.com/web-platform-dx/web-features/blob/main/features/scope.yml) (Newly 2026-03-24), [view transitions](https://github.com/web-platform-dx/web-features/blob/main/features/view-transitions.yml) (Newly 2025-10-14) and [`if()`](https://github.com/web-platform-dx/web-features/blob/main/features/if.yml) (not Baseline).

## Combined measurements

| Variant | ESM | CJS | IIFE |
| --- | --- | --- | --- |
| 4.2.2 | 2,870 B | 2,696 B | 2,696 B |
| JavaScript features, `inset` and `light-dark()`, current spinner and overlay | 2,761 B | 2,573 B | 2,582 B |
| The same, plus merged overlay, `:scope` and gradient ring | 2,391 B | 2,227 B | 2,227 B |
| Budget | 1,435 B | 1,348 B | 1,348 B |

Both combined variants also drop the guards for `matchMedia` and `animate`.

## Open questions

1. May the spec count on features that become Widely Available before the release? That would admit `@property` from 2027-01-09 and `@starting-style` from 2027-02-06.
2. Is there a wobble-free way to animate the gradient ring without `@property`? See issue 67.
3. Firefox and Safari behaviour was taken from specifications and compatibility data, not tested.

[baseline]: https://github.com/web-platform-dx/web-features/blob/main/docs/baseline.md
[bcd]: https://www.npmjs.com/package/@mdn/browser-compat-data/v/8.1.14
[vite]: https://vite.dev/config/build-options#build-target
[lightning]: https://lightningcss.dev/transpilation.html
[wf-conic]: https://github.com/web-platform-dx/web-features/blob/main/features/conic-gradients.yml
[wf-masks]: https://github.com/web-platform-dx/web-features/blob/main/features/masks.yml
[wf-waapi]: https://github.com/web-platform-dx/web-features/blob/main/features/web-animations.yml
[wf-fromasync]: https://github.com/web-platform-dx/web-features/blob/main/features/array-fromasync.yml
[wf-css]: https://github.com/web-platform-dx/web-features/blob/main/features/constructed-stylesheets.yml
[wf-logical]: https://github.com/web-platform-dx/web-features/blob/main/features/logical-properties.yml
[wf-dom]: https://github.com/web-platform-dx/web-features/blob/main/features/dom.yml
[wf-aria]: https://github.com/web-platform-dx/web-features/blob/main/features/aria-attribute-reflection.yml
[wf-ld]: https://github.com/web-platform-dx/web-features/blob/main/features/light-dark.yml
[wf-nesting]: https://github.com/web-platform-dx/web-features/blob/main/features/nesting.yml
[wf-has]: https://github.com/web-platform-dx/web-features/blob/main/features/has.yml
[wf-prop]: https://github.com/web-platform-dx/web-features/blob/main/features/registered-custom-properties.yml
[wf-ss]: https://github.com/web-platform-dx/web-features/blob/main/features/starting-style.yml
[wf-tb]: https://github.com/web-platform-dx/web-features/blob/main/features/transition-behavior.yml
[wf-popover]: https://github.com/web-platform-dx/web-features/blob/main/features/popover.yml
[wf-bf]: https://github.com/web-platform-dx/web-features/blob/main/features/backdrop-filter.yml
[spec-ld]: https://drafts.csswg.org/css-color-5/#light-dark
[spec-cs]: https://drafts.csswg.org/css-color-adjust-1/#color-scheme-prop
[spec-ss]: https://drafts.csswg.org/css-transitions-2/#defining-before-change-style
[spec-top]: https://drafts.csswg.org/css-position-4/#top-layer
[spec-nest]: https://drafts.csswg.org/css-nesting-1/#nest-selector
[spec-prop]: https://drafts.css-houdini.org/css-properties-values-api-1/#at-property-rule
[spec-adopt]: https://drafts.csswg.org/cssom-1/#dom-documentorshadowroot-adoptedstylesheets
[spec-csp]: https://w3c.github.io/webappsec-csp/#directive-style-src
[spec-ga]: https://drafts.csswg.org/web-animations-1/#dom-animatable-getanimations
[spec-fa]: https://tc39.es/ecma262/multipage/indexed-collections.html#sec-array.fromasync
