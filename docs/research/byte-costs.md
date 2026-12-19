# Where the bytes of 4.2.2 go

Research for [issue 68](https://github.com/isakhauge/nanosplash/issues/68), part of [the size map](https://github.com/isakhauge/nanosplash/issues/64). Measured on 2026-12-19 at commit `d4aeb37` (4.2.2).

## Answer

**The current architecture cannot reach the budget while it keeps the documented features.** Dropping every undocumented behaviour and writing out every helper still leaves about 1,000 B too much. With every optional feature removed as well, the remaining core is only 110 to 250 B below the budget, and the documented features need far more than that.

Sizes are gzipped bytes of the whole bundle. The ESM column has its whitespace removed in every row, so that the three columns can be compared.

| Variant                                                                      | ESM      | CJS      | IIFE     |
| ---------------------------------------------------------------------------- | -------- | -------- | -------- |
| Published 4.2.2                                                              | 2870     | 2696     | 2696     |
| **Baseline for all savings below** (4.2.2, ESM whitespace removed)           | **2662** | **2696** | **2696** |
| **Budget**                                                                   | **1435** | **1348** | **1348** |
| A. All documented features, nothing else                                     | 2331     | 2361     | 2326     |
| B. A, with one pulsing dot as the spinner                                    | 2023     | 2071     | 2023     |
| C. B, without the label, hide and entrance animations                        | 1528     | 1575     | 1517     |
| D. C, without `showDelay` and `minDuration` (the CDN script cannot set them) | 1299     | 1354     | 1301     |
| **Floor: every optional feature removed, SVG spinner kept**                  | **1186** | **1230** | **1190** |
| Floor with one pulsing dot                                                   | 919      | 976      | 927      |

The floor shows one splash per container with a label, hides it by id, and keeps the ARIA attributes, `version` and the basic `--ns-*` properties. It has no jobs, motion, timing, recycling, `hide()` without an id, `hide('*')`, dark theme, reduced motion, blur or shadow. 550 B of its 1,190 B (IIFE) is the stylesheet and 640 B is the script.

What this means for the next tickets:

- **The Web Animations code is the largest redesign target.** The label shuffle and the animated hide cost about 460 B together, but only 170 B and 118 B when removed one at a time, because they share their helpers. A redesign pays off only if it replaces both.
- **The spinner is the largest single item**, at about 290 B.
- **Undocumented behaviours are a small part**: 212 to 249 B in total. 70 B of that is label truncation, which users would notice.
- **The CDN script carries timing code that it can never use.** It calls `useNs()` without options, so `showDelay` and `minDuration` cannot be set there. They cost 213 B of the IIFE.
- **Recycling is nearly free by itself** (-3 to +2 B on the floor). Its 206 B in the table is mostly the label shuffle, which has no purpose without it.

## Cost of each feature

Each row removes one thing from the source and rebuilds. The numbers are bytes saved against the baseline. Rows marked _noise_ save less than 10 B in all three bundles and should not decide anything on their own. "Failing tests" counts the repository tests that fail; their names are listed [below](#failing-tests).

**Documented features**

| Removed                            | ESM | CJS | IIFE | What a user loses                                                               | Documented              | Failing tests |
| ---------------------------------- | --- | --- | ---- | ------------------------------------------------------------------------------- | ----------------------- | ------------- |
| Labeled jobs                       | 123 | 120 | 123  | `show()` no longer accepts `[label, job]` pairs or lists                        | docs.md 57–58, 122–129  | 9             |
| Label shuffle                      | 161 | 175 | 170  | The label changes at once, without motion                                       | docs.md 215             | 5             |
| Animated hide                      | 120 | 119 | 118  | The splash disappears at once                                                   | docs.md 159             | 3             |
| Entrance fade and rise (CSS)       | 63  | 62  | 66   | The splash appears at once                                                      | docs.md 257 mentions it | none          |
| `showDelay`                        | 92  | 84  | 92   | The option; short tasks flash a splash                                          | docs.md 240             | 3             |
| `minDuration`                      | 90  | 92  | 88   | The option; a splash can blink                                                  | docs.md 241             | 4             |
| `hide()` without an argument       | 48  | 49  | 49   | The oldest splash cannot be hidden without its id                               | docs.md 153, 219        | 3             |
| FIFO order only (the sort)         | 14  | 12  | 14   | `hide()` takes the first splash in the page, not the oldest                     | docs.md 153, 219        | none          |
| `hide('*')`                        | 12  | 12  | 13   | All splashes cannot be hidden in one call                                       | docs.md 155             | none          |
| Recycling                          | 197 | 210 | 206  | A second `show()` replaces the splash: new id, the spinner restarts, no shuffle | docs.md 62, 208         | 10            |
| Fallback without `Element.animate` | 15  | 16  | 18   | Errors in environments without it, such as jsdom                                | docs.md 159, 215        | 20            |
| Reduced motion in the script       | 35  | 32  | 37   | Label changes and hiding still move                                             | docs.md 159, 215        | 1             |
| Reduced motion in the stylesheet   | 56  | 49  | 56   | Entrance and spinner keep their full motion                                     | docs.md 257             | 1             |
| Dark theme from the OS setting     | 30  | 26  | 31   | No automatic dark theme                                                         | README 109              | none          |
| `data-theme` override              | 28  | 25  | 28   | The page cannot force light or dark                                             | README 109              | none          |
| Shadows and `--ns-shadow-color`    | 56  | 51  | 56   | Label and spinner are flat                                                      | README 133              | none          |
| Blur and `--ns-blur`               | 33  | 32  | 33   | The page behind stays sharp                                                     | docs.md 276             | 1             |
| ARIA attributes                    | 62  | 66  | 62   | Screen readers are not told                                                     | docs.md 254–256         | 2             |
| `version`                          | 14  | 19  | 14   | The property                                                                    | docs.md 179             | 3             |

**Undocumented behaviours**

| Removed                                                        | ESM | CJS | IIFE | What a user loses                                            | Listed in #69 | Failing tests |
| -------------------------------------------------------------- | --- | --- | ---- | ------------------------------------------------------------ | ------------- | ------------- |
| Replacing an outdated style tag                                | 31  | 30  | 30   | After two versions on one page, the older stylesheet stays   | yes           | 1             |
| Waiting for `load` before `window.ns`                          | 0   | 0   | 34   | Nothing known. `window.ns` exists earlier                    | yes           | none          |
| Splash is the first child of its host                          | 22  | 20  | 22   | It becomes the last child, which affects `:last-child` rules | yes           | 1             |
| Fallback without `matchMedia` (noise)                          | 6   | 5   | 6    | An error where it is missing                                 | yes           | 1             |
| Tolerating a splash that other code removed (noise)            | 7   | 7   | 8    | An error when the pending hide finishes                      | yes           | 1             |
| Defaults for `.ns` elements the library did not create (noise) | 6   | 6   | 6    | Nothing: no check changed                                    | yes           | none          |
| `hide()` with nothing to hide, or an unknown id (noise)        | 3   | 2   | 4    | It throws. A job also rejects if its splash is already gone  | **no**        | 3             |
| `show()` cancels a hide that waits for `minDuration`           | 16  | 16  | 17   | The splash just shown disappears                             | **no**        | 1             |
| A second `hide()` on a leaving splash does nothing (noise)     | 4   | 4   | 5    | The exit starts again                                        | **no**        | none          |
| Hiding during a label change                                   | 14  | 12  | 13   | The label comes back in while the overlay fades              | **no**        | none          |
| Resetting the shuffle state after an error (noise)             | 7   | 5   | 7    | Nothing known: no check changed                              | **no**        | none          |
| Stylesheet default for `--ns-show-delay` (noise)               | 6   | 4   | 6    | Nothing: the script always sets it                           | **no**        | none          |
| Label truncation, both rules                                   | 70  | 70  | 70   | Long labels run past the overlay                             | **no**        | none          |
| Only the fullscreen label width rule                           | 21  | 19  | 21   | Fullscreen labels use the 80% rule of containers             | **no**        | none          |
| Hiding the empty label slot                                    | 11  | 10  | 11   | The spinner alone is slightly off-centre                     | **no**        | none          |
| Overlay follows the host's `border-radius`                     | 12  | 11  | 12   | Square corners on rounded hosts                              | **no**        | none          |

**Spinner drawing and code structure**

| Removed                                      | ESM | CJS | IIFE | What a user loses                      | Failing tests |
| -------------------------------------------- | --- | --- | ---- | -------------------------------------- | ------------- |
| SVG arc spinner, replaced by one pulsing dot | 291 | 282 | 289  | The drawing                            | 1             |
| Class name constants, replaced by literals   | 57  | 64  | 60   | Nothing                                | none          |
| Early return for an empty job list           | 17  | 16  | 17   | Nothing: the loop already returns `[]` | none          |
| `doc()`                                      | 10  | 10  | 9    | Nothing                                | none          |
| `bod()`                                      | 8   | 11  | 9    | Nothing                                | none          |
| `toArray()` (noise)                          | 4   | 6   | 5    | Nothing                                | none          |
| `all()` (noise)                              | 3   | 7   | 3    | Nothing                                | none          |
| `first()` (noise)                            | 3   | 6   | 4    | Nothing                                | none          |
| `parseRef()` (noise)                         | 7   | 6   | 7    | Nothing                                | none          |
| `div()`                                      | 6   | 14  | 8    | Nothing                                | none          |
| `parseHtml()`                                | -12 | -4  | -12  | Nothing                                | none          |
| All eight helpers together                   | 40  | 37  | 39   | Nothing                                | none          |

`parseRef()`, `div()` and the others are written out where they are called. `parseHtml()` is the only helper whose removal makes the bundles larger.

## Savings that do not add up

| Removed together                                  | ESM | CJS | IIFE | Sum of the single rows |
| ------------------------------------------------- | --- | --- | ---- | ---------------------- |
| Label shuffle and animated hide                   | 456 | 462 | 466  | 281 / 294 / 288        |
| Shuffle, animated hide and entrance               | 528 | 534 | 538  | 344 / 356 / 354        |
| Reduced motion, script and stylesheet             | 95  | 92  | 96   | 91 / 81 / 93           |
| All motion except the spinner, and reduced motion | 574 | 582 | 584  | 435 / 437 / 447        |
| `showDelay` and `minDuration`                     | 211 | 206 | 213  | 182 / 176 / 180        |
| `hide()` and `hide('*')`                          | 63  | 64  | 64   | 60 / 61 / 62           |
| Both dark theme rules                             | 67  | 62  | 67   | 58 / 51 / 59           |
| Dark theme, shadows and blur                      | 150 | 140 | 149  | 147 / 134 / 148        |
| All undocumented behaviours                       | 215 | 212 | 249  | 215 / 202 / 251        |
| Helpers, constants and the early return           | 122 | 122 | 124  | 103 / 136 / 110        |

- **Worth more together:** the shuffle with the animated hide (about 170 B more than the sum), and the two timing options (about 30 B more). Each pair shares code that goes only when both are gone.
- **Counted twice:** recycling includes the label shuffle, and label truncation includes the fullscreen width rule. The sums above leave out the width rule.
- **About additive:** the theme, `hide` and undocumented rows.

The other direction shows what each feature costs on the bare floor, where it has nothing to share bytes with. These are the costs to expect in a new, small design. Negative means smaller.

| Added to the floor               | ESM  | CJS  | IIFE |
| -------------------------------- | ---- | ---- | ---- |
| Recycling                        | -2   | -3   | +2   |
| `hide()` with nothing to hide    | +4   | +4   | +3   |
| `hide('*')`                      | +15  | +15  | +20  |
| Blur                             | +35  | +32  | +38  |
| `hide()` in FIFO order           | +47  | +50  | +51  |
| Shadows                          | +52  | +53  | +57  |
| Reduced motion in the stylesheet | +57  | +58  | +59  |
| Dark theme                       | +68  | +69  | +72  |
| Label truncation                 | +71  | +72  | +74  |
| Entrance animation               | +88  | +90  | +91  |
| `minDuration`                    | +103 | +96  | +93  |
| `showDelay`                      | +134 | +117 | +126 |
| Labeled jobs                     | +136 | +131 | +134 |
| Both timing options              | +217 | +201 | +207 |
| Animated hide, with recycling    | +247 | +241 | +248 |
| Label shuffle, with recycling    | +295 | +301 | +302 |
| Both, with recycling             | +393 | +397 | +399 |

The floor has 249, 118 and 158 B left under the budget (ESM, CJS, IIFE). Labeled jobs alone would already exceed that in the CJS bundle.

## Undocumented behaviours

"Documented" means described in `docs.md`, or in the theming section of `README.md`, which is the only place that mentions `data-theme` and `--ns-shadow-color`.

Nine behaviours are missing from the list in [issue 69](https://github.com/isakhauge/nanosplash/issues/69), counting the two label width rows as one. They are marked **no** in the table. Notes on the ones that need care:

- **Two are protection, not extras.** Without the check for an empty result, `hide()` with nothing to hide throws. Without the cancelling of a deferred hide, a splash that was just shown again disappears. Variants A to D leave both out; keeping them costs about 20 B. `docs.md` line 159 promises cancelling only for the exit animation.
- **Tolerance for foreign `.ns` elements is already broken in 4.2.2.** With an element that has the class `ns` but was not created by the library, `hide('*')` throws `Cannot read properties of null (reading 'animate')`, and `show()` in the same container throws as well. Both were confirmed in Chrome 159. The existing test passes only because jsdom has no `Element.animate`. The `?? 0` defaults in the code have no visible effect.
- **The `load` event** costs 34 B, in the IIFE only. Nothing in the code needs it, because `useNs()` does not touch the page. Without it, `window.ns` is available as soon as the script has run.
- **The default for `--ns-show-delay`** in the stylesheet is never used, because `show()` always sets the property on the host.

Three more undocumented behaviours could not be measured by removing code, because they follow from keeping the state on page elements:

- Two copies of the library on one page, such as ESM and the CDN script, see and hide each other's splashes.
- A hidden splash leaves empty `class` and `style` attributes on its host.
- The style tag has the id `ns`, which is also a global name in the page.

## Method

Run from the repository root, after `bun install --frozen-lockfile`:

```sh
node scripts/size/size.mjs [folder]                # raw, gzip and brotli against the budget
node scripts/size/measure.mjs --out /tmp/ns-size   # every variant, about 70 seconds
node scripts/size/measure.mjs --no-tests jobs exit # only some variants
node scripts/size/chrome.mjs /tmp/ns-size          # computed styles, needs Chrome
```

`size.mjs` measures any source tree with the same layout, so later prototypes can use it.

- **Variants.** `scripts/size/source/` holds `ns.ts` and `ns.css` with `//#if feature` lines around each feature. `variants.mjs` lists the features, writes out removed helpers, and drops imports and helpers that nothing uses any more. Every variant is real source code in a temporary copy of the repository. The script stops if the full version does not build to exactly the same bytes as `src/`.
- **Build.** The installed Vite+ 1.11.1 (Oxc and Lightning CSS) with the settings of `vite.config.ts`, plus `output.minify: true`, which removes the ESM whitespace. It changes nothing in the CJS and IIFE bundles. The shipped settings reproduce 2870 / 2696 / 2696 exactly.
- **Sizes.** Node 26.15.0, `zlib.gzipSync` at level 9, zlib 1.2.12. Three complete runs gave identical numbers.
- **Behaviour.** `smoke.mjs` runs about 45 checks in jsdom on each of the three bundles: with and without `Element.animate`, without `matchMedia`, and with reduced motion. In every variant, all checks of the core behaviour passed, and the failing checks belonged to the removed features or to features that depend on them.
- **Tests and types.** The repository's own tests ran against each variant, without coverage. `tsc` found no errors in the source of any variant, which also rules out unused leftovers inside each file.
- **Chrome.** `chrome.mjs` compares 30,240 computed values per variant in Chrome 159, for a body splash, a nested one and one without a label, with light, dark and reduced-motion settings. Only the properties that belong to the removed feature changed.

## Limits

- Rows use the current minifier. [The build research](https://github.com/isakhauge/nanosplash/blob/research/build-and-gzip/docs/research/build-and-gzip.md) found at most 239 B (ESM), 279 B (CJS) and 264 B (IIFE) from a better minifier and code patterns, measured from the same baseline. Part of that is already in rows A to D, as constants and helpers, so it cannot simply be subtracted.
- A removal is one reasonable edit, not the smallest possible one. The floor describes this architecture and is not a lower limit for a different one.
- The dot spinner is the simplest safe option from [issue 67](https://github.com/isakhauge/nanosplash/issues/67), used here only to show the size of the drawing. Its look was not reviewed.
- "Recycling" was removed by replacing the old splash. Allowing several splashes in one container would break the cleanup of the host.
- The timing options cannot be exercised in the IIFE, so their checks ran only on ESM and CJS.
- Motion itself was not watched in a browser. The checks use a stand-in for `Element.animate`. Nothing ran in Safari or Firefox.
- FIFO order, `hide('*')` with several splashes, the dark theme, the shadows and most undocumented behaviours can be removed without failing any repository test. The existing tests do not protect them.

## Failing tests

- **Labeled jobs:** shows before the job starts and resolves with its result; hides and rethrows when the job rejects; runs an array of pairs sequentially, updating the label per job; reuses a single splash element across the sequence; fails fast: later jobs never start after a rejection; shows spinner only when a pair has empty text; drops the text mid-sequence when a later pair has empty text; resolves an empty array without showing a splash; still runs jobs when the container cannot be resolved.
- **Label shuffle:** pans the pair up and out, then rises the new pair in; coalesces label changes made mid-shuffle to the latest; runs another round when the label changes during the enter; animates where matchMedia is unavailable; shuffles a label in on a spinner-only splash.
- **Animated hide:** animates the pair and overlay out before removal on hide; treats an animating-out splash as pending removal; re-show during the exit cancels it and keeps the splash.
- **`showDelay`:** sets the show delay custom property on the host; defaults the show delay to 0ms without timing options; removes immediately when hidden within the show delay window.
- **`minDuration`:** defers removal until minDuration has elapsed; ignores a second hide while removal is pending; FIFO hide skips instances pending removal; re-show cancels a pending removal and recycles the element.
- **`hide()` without an argument:** treats an animating-out splash as pending removal; removes the oldest Nanosplash element (FIFO); FIFO hide skips instances pending removal.
- **Recycling:** pans the pair up and out, then rises the new pair in; coalesces label changes made mid-shuffle to the latest; runs another round when the label changes during the enter; animates where matchMedia is unavailable; shuffles a label in on a spinner-only splash; re-show during the exit cancels it and keeps the splash; hide mid-shuffle leaves the pair out and removes the splash; reuses an existing Nanosplash in the same container; re-show cancels a pending removal and recycles the element; reuses a single splash element across the sequence.
- **Fallback without `Element.animate`:** keeps the spinner to the left of the text, also after recycling; swaps instantly where Element.animate is unavailable; removes the oldest Nanosplash element (FIFO); removes a specific Nanosplash by ID; removes all Nanosplash elements when given "*"; removes the host class when hiding a scoped instance; hides immediately after the delay window when no minDuration is set; defers removal until minDuration has elapsed; removes immediately when minDuration has already passed; ignores a second hide while removal is pending; FIFO hide skips instances pending removal; shows before the job starts and resolves with its result; hides and rethrows when the job rejects; runs an array of pairs sequentially, updating the label per job; reuses a single splash element across the sequence; fails fast: later jobs never start after a rejection; shows spinner only when a pair has empty text; drops the text mid-sequence when a later pair has empty text; toggles aria-busy on the host element; safely removes foreign .ns elements it did not create.
- **Reduced motion in the script:** swaps instantly under prefers-reduced-motion.
- **Reduced motion in the stylesheet:** respects prefers-reduced-motion in the stylesheet.
- **Blur and `--ns-blur`:** exposes public --ns-* theming hooks in the injected stylesheet.
- **ARIA attributes:** marks the splash as a polite live status region; toggles aria-busy on the host element.
- **`version`:** exposes the useNs factory on window; exposes the Nanosplash API on window after the load event; exposes the version from package.json.
- **Replacing an outdated style tag:** replaces stale style content if an old ns style exists.
- **Splash is the first child of its host:** inserts the Nanosplash before existing children so it renders on top.
- **Fallback without `matchMedia`:** animates where matchMedia is unavailable.
- **Tolerating a splash that other code removed:** handles the splash being detached externally before deferred removal fires.
- **`hide()` with nothing to hide, or an unknown id:** removes at once when the splash was detached before hiding; does nothing when given an unknown ID; does nothing when hiding with an empty queue.
- **`show()` cancels a hide that waits for `minDuration`:** re-show cancels a pending removal and recycles the element.
- **SVG arc spinner, replaced by one pulsing dot:** marks the splash as a polite live status region.
