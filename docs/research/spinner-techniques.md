# Which spinner techniques cannot wobble?

Research for [#67](https://github.com/isakhauge/nanosplash/issues/67), part of [#64](https://github.com/isakhauge/nanosplash/issues/64). Written 2026-12-19 against Nanosplash 4.2.2 and Chromium 159 (commit `d5259508`, Windows stable).

## Verdict

"Wobble" means that the centre of the spinner moves as it animates, as reported in [#52](https://github.com/isakhauge/nanosplash/issues/52). Sizes are the change in the whole 4.2.2 IIFE bundle (2,696 B gzipped).

| Technique | Verdict | Runs on (Chromium) | IIFE size | Main reason |
| --- | --- | --- | --- | --- |
| Opacity pulse, one dot | **Safe** | Compositor | −298 B | Nothing moves; measured drift 0 |
| Opacity pulse, three dots | **Safe** | Compositor | −235 B | Same |
| Stroke dash offset, solid arc on one circle | **Safe** | Main thread, repaints | −159 B | The circle is fixed; only the visible part changes |
| Stroke dash offset, growing arc on two laps | **Safe** | Main thread, repaints | −125 B | Same |
| Conic gradient with `@property` angle | **Safe, but not yet allowed** | Main thread, repaints | −197 B | The box is fixed, but `@property` is Widely Available only from 2027-01-09 |
| Scale pulse, one dot | **Unproven** | Compositor for HTML boxes | −280 B | Cannot orbit, but the centre can drift by a fraction of a pixel |
| Background position, soft sheen | **Unproven** | Main thread, repaints | −261 B | The box is fixed; the moving image can be snapped to pixels |
| Background position, a moving shape | **Unsafe** | Main thread, repaints | not measured | The shape jumped up to 0.5 device px off its path |
| Unicode glyph frames | **Unproven** | Main thread, repaints | −230 B | No pivot, but glyph shapes and positions depend on the font |
| Stepped rotation, `steps(8)` | **Unsafe** | As continuous rotation | not measured | Same pivot error as smooth rotation, 0.35 device px |
| Continuous rotation, any element | **Unsafe** | Compositor, or main thread for scaled SVG | −262 B (border on a `div`) | The original bug |

**Recommendation.** Use the one-dot opacity pulse if size matters most. Use the solid dash arc if the spinner must still look like a ring. No Windows machine was used, so "safe" means that the technique has no moving pivot by construction and showed no orbit in Chromium on macOS at emulated Windows scale factors.

## What really causes the wobble

The changelog for [4.1.6](https://github.com/isakhauge/nanosplash/blob/d4aeb37/CHANGELOG.md) says that Chromium rotates the spinner's layer as a bitmap, away from its true pivot. The conclusion (do not rotate) holds. The explanation is only partly right.

**1. HTML boxes have a real pivot error.** Chromium computes the transform origin from the [unrounded size of the box](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/paint_property_tree_builder.cc#L1383), but paints backgrounds in a [rectangle rounded to whole device pixels](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/box_painter_base.cc#L1249). The default spinner is 18 CSS px, which is 22.5 device px at 125%. The two centres then differ by 0.25 px on each axis, or 0.354 px in total. The measured orbit was 0.355 px. When the size was a whole number of device pixels (16, 20 or 40 CSS px at 125%), the orbit was 0.000 px with GPU rendering.

**2. The old SVG spinner did not have that error.** While an element rotates, Chromium [drops the fractional part of its position](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/paint_property_tree_builder.cc#L708), and an inline SVG is [moved to the rounded position but not rescaled](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/svg_root_painter.cc#L28). (The rescaling code exists, but its flag has [status "test"](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/platform/runtime_enabled_features.json5#L6823).) The drawing centre and the pivot therefore agree. A rotated solid ring confirmed this: its orbit was only 0.022 px at 18 px and 125%.

**3. A rotated SVG arc still orbits.** The same ring drawn with dashes orbited by 0.186 px, close to the "~0.2 device px" in the changelog. It also orbited by 0.130 px at 16 px, where the size is a whole number of device pixels, which matches the changelog's remark that snapping did not help. The likely explanation, inferred from these measurements, is that small anti-aliasing errors make the drawn arc slightly lopsided, and rotating the finished picture turns that fixed error into a circle. Layers are [drawn with linear filtering](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/components/viz/service/display/skia_renderer.cc#L324) when they are rotated.

**4. The 4.1.4 hints could not help.** A running transform animation already [gives the element its own layer](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/compositing/compositing_reason_finder.cc#L593). Adding `will-change` changed nothing in the measurements (0.186 px with and without it), and neither did the `drop-shadow` on the parent (0.184 px).

**5. The SVG rotation did not even run on the compositor.** Chromium [refuses to run SVG transform animations on the compositor when the effective zoom is not 1](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/animation/compositor_animations.cc#L1219). Traces from Chrome 159 confirmed this: every SVG rotation was refused at scale factors 1.25 and 2, and none at 1. A dash animation on the main thread is therefore no step back for Windows users at 125%.

No Chromium bug report that matches #52 was found. WebKit has two open reports of wobbling SVG rotation: [246691](https://bugs.webkit.org/show_bug.cgi?id=246691) and [196220](https://bugs.webkit.org/show_bug.cgi?id=196220). Sanity describes [the same problem in Safari](https://www.sanity.io/engineering/we-fixed-wobbly-spinners-in-safari-without-ai) and rounds the size to an even number of pixels. That does not solve our case: 18 px is already even, and CSS pixels are not device pixels at 125%. Rotation is therefore a risk beyond Chromium too.

## Measurements

Chrome 159 ran headless on macOS with `--force-device-scale-factor`. Each shape looked the same after half a turn, so its centre of mass should stay still. Each animation was paused at 24 points in its cycle and captured.

- **Orbit** is the part of the movement that goes round once per cycle. This is the wobble.
- **Other** is the largest remaining movement.

All values are device pixels, for an 18 CSS px spinner.

| Technique | 125% orbit / other | 150% orbit / other | 125%, software rendering |
| --- | --- | --- | --- |
| SVG arc, rotated | 0.186 / 0.026 | 0.103 / 0.015 | 0.345 / 0.041 |
| SVG arc, rotated, 4.1.4 hints and shadow | 0.184 / 0.023 | 0.104 / 0.015 | 0.324 / 0.040 |
| SVG arc, `steps(8)` rotation | 0.183 / 0.064 | 0.107 / 0.034 | 0.309 / 0.094 |
| SVG arc, SMIL rotation | 0.086 / 0.112 | 0.097 / 0.053 | 0.153 / 0.261 |
| `div` with border, rotated | 0.355 / 0.023 | 0.000 / 0.001 | 0.412 / 0.123 |
| Masked `div`, `steps(8)` rotation | 0.350 / 0.117 | 0.000 / 0.000 | 0.349 / 0.124 |
| Dash offset | 0.000 / 0.172 | 0.000 / 0.135 | 0.000 / 0.350 |
| Conic gradient, `@property` | 0.000 / 0.000 | 0.005 / 0.104 | 0.000 / 0.008 |
| Scale pulse | 0.032 / 0.088 | 0.001 / 0.010 | 0.044 / 0.140 |
| Opacity pulse | 0.000 / 0.000 | 0.000 / 0.000 | 0.000 / 0.001 |
| Background-position dot, distance from a straight path | 0.475 | 0.508 | 0.475 |

The dash offset has no orbit, but its "other" value is not zero. The ends of the arc are anti-aliased differently as they move. The ring itself stays in place. The shipped 4.2.2 spinner behaves the same way.

**Limits.** macOS uses a different graphics backend from Windows. The layout and painting code cited above is shared, but the exact anti-aliasing errors can differ. The original report was never reproduced here on Windows, and #52 contains no confirmation from a Windows user that 4.2.0 fixed it.

## Candidates

Chromium can run only [a short list of properties](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/animation/compositor_animations.cc#L77) on the compositor: transforms, opacity, filters, and in some cases background colour and clip path. Traces confirmed that `stroke-dashoffset`, `background-position` and the registered angle were refused. Work on the main thread can stutter while the page is busy, which is common during loading.

Sizes come from replacing the spinner in the published 4.2.2 files and compressing the whole bundle with Node `zlib`, level 9. Every variant was rendered in Chrome in normal and reduced-motion mode. The savings will change somewhat as the rest of the bundle shrinks.

| Variant | ESM | CJS | IIFE |
| --- | --- | --- | --- |
| 4.2.2 | 2,870 | 2,696 | 2,696 |
| Opacity pulse, one dot | 2,580 | 2,409 | 2,398 |
| Scale pulse, one dot | 2,597 | 2,429 | 2,416 |
| Background-position sheen | 2,615 | 2,447 | 2,435 |
| Opacity pulse, three dots | 2,638 | 2,468 | 2,461 |
| Unicode glyph frames | 2,641 | 2,475 | 2,466 |
| Conic gradient, `@property` | 2,674 | 2,505 | 2,499 |
| Solid dash arc | 2,714 | 2,543 | 2,537 |
| Growing dash arc | 2,744 | 2,575 | 2,571 |

In the sketches, "existing entrance" means the current `nsAscend` animation. All of them use `--ns-color` and take their size from `--ns-rel-size`, which follows `--ns-size`.

### Opacity pulse: safe

```css
.nss {
  background: var(--ns-color);
  border-radius: 50%;
  animation:
    nsAscend 0.5s backwards,
    nsFade 1s infinite alternate;
}
@media (prefers-reduced-motion: reduce) {
  .nss { animation-duration: 0s, 4s; }
}
```

It needs no SVG and no new keyframes, because it reuses `nsFade`. The empty `div` also needs no `aria-hidden`. Opacity changes no geometry. Opacity has been [Widely Available since 2018](https://github.com/web-platform-dx/web-features/blob/main/features/opacity.yml.dist).

Three dots need three elements with different `animation-delay` values and cost 63 B more.

### Stroke dash offset: safe

```html
<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="20" /></svg>
```

```css
@keyframes nsSpin { to { stroke-dashoffset: -125.66px; } }
.nss circle {
  fill: none;
  stroke: var(--ns-color);
  stroke-linecap: round;
  stroke-dasharray: 90 35.66;
  animation: nsSpin 1.5s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .nss circle { animation-duration: 6s; }
}
```

The dash and gap add up to the circumference, so the arc passes the start of the circle without a break. This looks like the current reduced-motion spinner. For an arc that grows and shrinks, use a path of two laps and these keyframes:

```css
/* path: stroke-dasharray: 1 300 */
@keyframes nsSpin {
  50% { stroke-dasharray: 90 300; stroke-dashoffset: -50px; }
  to { stroke-dashoffset: -125.66px; }
}
```

The current eight laps are needed only to make each breath end in a new place. Both properties are part of SVG, which has been [Widely Available since 2022](https://github.com/web-platform-dx/web-features/blob/main/features/svg.yml.dist).

### Conic gradient with a registered angle: safe, but too new

```css
@property --ns-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes nsSpin { to { --ns-a: 360deg; } }
.nss {
  background: conic-gradient(from var(--ns-a), #0000, var(--ns-color));
  border-radius: 50%;
  mask: radial-gradient(closest-side, #0000 65%, #000 67%);
  animation: nsAscend 0.5s backwards, nsSpin 1s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .nss { animation-duration: 0s, 6s; }
}
```

- `@property` became Newly Available on [2024-07-09](https://github.com/web-platform-dx/web-features/blob/main/features/registered-custom-properties.yml.dist), with Firefox 128. The [30-month rule](https://github.com/web-platform-dx/web-features/blob/main/docs/baseline.md) makes it Widely Available on 2027-01-09, three weeks after this research.
- Without `@property`, custom properties [animate in one jump](https://www.w3.org/TR/css-variables-1/#defining-variables), so older browsers would show a ring that does not move smoothly.
- [Conic gradients](https://github.com/web-platform-dx/web-features/blob/main/features/conic-gradients.yml.dist) (2023-05-17) and [masks](https://github.com/web-platform-dx/web-features/blob/main/features/masks.yml.dist) (2026-06-07) are already Widely Available.
- Chromium runs custom properties on the compositor [only for CSS Paint](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/animation/compositor_animations.cc#L438), so this technique repaints on the main thread.

### Scale pulse: unproven

```css
@keyframes nsSpin { to { scale: 0.4; } }
/* .nss as in the opacity pulse, with "nsSpin 0.8s infinite alternate" */
```

Scaling has the same rounded box and unrounded pivot as rotation, so the centre can shift while the size changes. It moves back and forth on a short line and cannot go round. At 18 px and 125% the drift was about 0.1 px. The individual `scale` property has been [Widely Available since 2025](https://github.com/web-platform-dx/web-features/blob/main/features/individual-transforms.yml.dist). For reduced motion, replace it with a slow fade.

### Background position: unproven for a sheen, unsafe for a shape

```css
@keyframes nsSpin { to { background-position: 200%; } }
.nss { background: linear-gradient(90deg, #0000, var(--ns-color), #0000) 0 / 200%; }
```

Chromium can [round the position of the background image to whole pixels](https://github.com/chromium/chromium/blob/d5259508ce2741a8a95a777bc5322901f84ffbf2/third_party/blink/renderer/core/paint/background_image_geometry.cc#L116). A dot moved this way jumped by up to half a pixel. A soft, repeating gradient has no sharp edge to reveal such jumps, but this was not measured.

### Unicode glyph frames: unproven

```css
@keyframes nsSpin { 0% { content: '⠋'; } 17% { content: '⠙'; } /* four more */ }
.nss::before { content: '⠋'; animation: nsSpin 0.9s infinite; }
```

There is no pivot, but the glyphs come from whichever font the system provides, so their size and position are outside our control. The CSS specification also says that generated content [must be available to assistive technology](https://www.w3.org/TR/css-content-3/#accessibility), so a screen reader may read the frames inside our `role="status"` region. Hiding them needs `aria-hidden`, which the measured size does not include.

### Rotation, smooth or stepped: unsafe

`steps(8)` only shows fewer positions on the same orbit, and each jump makes the error easier to see. Rotating inside the SVG did not help either: a rotated `<circle>` orbited by 0.115 px and SMIL by 0.086 px. Rotating a box is steady only when its size is a whole number of device pixels, which CSS cannot guarantee for every `--ns-size`, zoom level and display scale.

## Windows test that would settle the open points

Use Chrome on Windows with the display scale at 125%, then 150%, with the default `--ns-size` of 20px.

1. **Confirm the bug.** Load `nanosplash@4.1.5`, call `ns.show('Loading')`, and record the screen at 60 fps for 10 seconds. Zoom in 8 times. The ring should visibly circle. If it does not, the test setup cannot judge the other candidates.
2. **Confirm the safe candidates.** Repeat with the opacity pulse and the solid dash arc. The outer edge of the shape must stay on the same pixels in every frame.
3. **Judge the scale pulse and the sheen.** Repeat in the same way. Accept the scale pulse only if nobody can see its centre move at normal size. Accept the sheen only if its movement looks smooth.
4. **Judge the glyphs.** Compare all six frames on Windows, macOS and Android. Reject the technique if any frame has another width, height or baseline.

Opening `chrome://gpu` first shows whether hardware rendering is active. Software rendering made the orbit nearly twice as large here (0.345 px against 0.186 px), so it is worth testing both.
