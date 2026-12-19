<h1 align="center">
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/wordmark-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/wordmark-light.svg" width="100%" alt="Nanosplash: The art of the wait">
  </picture>
</h1>

<p align="center"><strong>The tiny loading screen for web artisans</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/v/nanosplash?label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/dw/nanosplash" alt="npm downloads per week"></a>
  <a href="https://bundlejs.com/?q=nanosplash"><img src="https://img.shields.io/bundlejs/size/nanosplash?label=gzipped" alt="bundle size, minified and gzipped"></a>
  <a href="https://github.com/isakhauge/nanosplash/actions/workflows/ci.yml"><img src="https://github.com/isakhauge/nanosplash/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://coveralls.io/github/isakhauge/nanosplash?branch=main"><img src="https://coveralls.io/repos/github/isakhauge/nanosplash/badge.svg?branch=main" alt="Coverage status"></a>
  <a href="./types/global.d.ts"><img src="https://img.shields.io/badge/TypeScript-ready-3178c6?logo=typescript&logoColor=white" alt="TypeScript ready"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/isakhauge/nanosplash?color=green" alt="MIT license"></a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/demo.svg" width="720" alt="Nanosplash demo: a translucent overlay with a spinner and the labels 'Loading user' and 'Loading posts' appears over a page, then fades away">
</p>

<p align="center">
  <a href="https://raw.githack.com/isakhauge/nanosplash/main/docs/index.html"><strong>Live demo</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="./docs.md"><strong>Full documentation</strong></a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <a href="./CHANGELOG.md"><strong>Changelog</strong></a>
</p>

Waiting is part of every app. Nanosplash makes it a calm, crafted moment: a soft overlay, a clear label, and nothing that blinks or jumps.

<p align="center">
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/features-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/features-light.svg" width="100%" alt="No flicker. Just flow. Fast work shows nothing. Slow work never flashes. Every step, named. Hand over your promises. The label follows along. Barely there. 1.3 kB gzipped. Zero dependencies. Any space. Any size. The whole page, or a single card.">
  </picture>
</p>

Flicker-free timing is opt-in: set [`showDelay` and `minDuration`](#anti-flicker-timing) once.

## Why Nanosplash

- **~1.3 kB gzipped.** Smaller than most icons. Nothing else to ship.
- **Zero dependencies.** Plain TypeScript, plain CSS. Each splash brings its styles and takes them along.
- **Framework-agnostic.** Works in vanilla JS, React, Vue, Svelte, Angular, or any plain `<script>` tag.
- **Three-call API.** `show()`, `hide()`, `version`. Nothing to learn, nothing to configure.
- **Fullscreen or scoped.** Overlay the whole page or any element you pass in, by selector or reference.
- **Labeled async jobs.** Hand `show()` your promises. The label updates per step and the splash hides itself when done.
- **Anti-flicker timing.** Optional `showDelay` and `minDuration` so fast requests never blink a spinner.
- **Accessible and themeable.** `role="status"`, `aria-live`, reduced-motion support, automatic dark mode, and `--ns-*` CSS custom properties.
- **ESM, CJS, and IIFE builds** with bundled TypeScript types.

## Install

```bash
npm install nanosplash
```

Or drop it in from a CDN with no build step. This exposes a ready-made `window.ns` once the page has loaded:

```html
<script src="https://unpkg.com/nanosplash/dist/iife/ns.iife.js"></script>
```

Works in Chrome and Edge 125, Firefox 127, Safari 17.5, and later.

## Quick start

```js
import { useNs } from 'nanosplash'

const ns = useNs()

ns.show('Loading')
// ...do work...
ns.hide()
```

## Usage

### Fullscreen or scoped to an element

```js
ns.show() // fullscreen spinner, no text
ns.show('Loading') // fullscreen spinner with a label
ns.show('Fetching data', '#dashboard') // inside an element, by CSS selector
ns.show('Please wait', document.querySelector('.card')) // by element reference
```

Calling `show()` again on the same container updates the label instead of stacking a second spinner. The fullscreen splash never touches the page's scroll position.

### Run work under a splash

Pass a `[label, job]` pair and the splash lives exactly as long as the job. Pass several pairs and they run in order under one splash, with the label updating as each step starts. Results come back as a typed tuple.

```js
const user = await ns.show(['Loading user', () => fetchUser()])

const [profile, posts] = await ns.show([
  ['Loading user', () => fetchUser()],
  ['Loading posts', () => fetchPosts()],
])
```

Rejections propagate after the splash is hidden, so a normal `try`/`catch` works.

### Hide

```js
ns.hide() // hide the oldest active splash
ns.hide(id) // hide one specific splash, using the id returned by show()
ns.hide('*') // hide every active splash
```

### Anti-flicker timing

Configure once and every splash from that instance follows the same rules. The splash stays invisible for `showDelay` ms and, once visible, stays for at least `minDuration` ms. Requests that finish inside the delay never show a spinner at all.

```js
const ns = useNs({ showDelay: 150, minDuration: 400 })
```

These options need the npm package; the CDN script runs without them.

## Theming

Nanosplash ships light and dark defaults that follow `prefers-color-scheme`, with a `data-theme="light|dark"` attribute on the root element as an override. The defaults apply only where you set nothing, so any value of yours wins regardless of load order.

```css
:root {
  --ns-color: tomato;
  --ns-size: 24px;
  --ns-bg: rgba(0, 0, 0, 0.8);
}

/* Theme only the loaders inside one panel */
#dashboard {
  --ns-color: white;
  --ns-bg: rgba(0, 0, 0, 0.6);
}
```

| Property            | Default                         | Controls                              |
| ------------------- | ------------------------------- | ------------------------------------- |
| `--ns-color`        | `DarkSlateGray`                 | Spinner and text color                |
| `--ns-size`         | `20px`                          | Base size; the spinner scales from it |
| `--ns-font`         | `'Inter', 'Helvetica', 'Arial'` | Label font stack                      |
| `--ns-weight`       | `400`                           | Label font weight                     |
| `--ns-bg`           | `rgba(255, 255, 255, 0.9)`      | Overlay background                    |
| `--ns-blur`         | `blur(5px)`                     | Backdrop blur                         |
| `--ns-shadow-color` | `rgba(0, 0, 0, 0.25)`           | Text and spinner shadow               |
| `--ns-z-index`      | `9999999999`                    | Overlay z-index                       |

### The liquid theme

The aqua-to-mint look of the Nanosplash brand. Paste it into your stylesheet; it follows light and dark mode like the defaults do.

```css
:root {
  --ns-color: #0b6474;
  --ns-bg: rgba(240, 251, 249, 0.78);
  --ns-blur: blur(12px);
  --ns-shadow-color: rgba(17, 135, 160, 0.25);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    --ns-color: #8fe6d6;
    --ns-bg: rgba(6, 24, 29, 0.72);
    --ns-shadow-color: rgba(63, 191, 208, 0.5);
  }
}

:root[data-theme='dark'] {
  --ns-color: #8fe6d6;
  --ns-bg: rgba(6, 24, 29, 0.72);
  --ns-shadow-color: rgba(63, 191, 208, 0.5);
}
```

## Accessibility

- The splash has `role="status"` and `aria-live="polite"`, so the label is announced when it appears or changes.
- The host container gets `aria-busy="true"` while a splash is active and loses it on hide.
- Under `prefers-reduced-motion: reduce`, fades and movement are disabled, and the spinner moves six times slower.

## API at a glance

| Call                               | Returns                   | Description                                                                 |
| ---------------------------------- | ------------------------- | --------------------------------------------------------------------------- |
| `useNs(options?)`                  | `{ show, hide, version }` | Create an API instance. `options` sets `showDelay` and `minDuration`.       |
| `show(label?, inside?)`            | `number \| null`          | Show a splash. Returns its id, or `null` if `inside` could not be resolved. |
| `show([label, job], inside?)`      | `Promise<T>`              | Run one job under a splash and resolve with its result.                     |
| `show([[label, job], …], inside?)` | `Promise<[T1, T2, …]>`    | Run jobs sequentially under one splash and resolve with a tuple.            |
| `hide(id?)`                        | `void`                    | Hide the oldest splash, a specific id, or all with `'*'`.                   |
| `version`                          | `string`                  | The installed Nanosplash version.                                           |

`inside` accepts an `Element` or a CSS selector string. See the [full documentation](./docs.md) for every detail, including instance recycling, FIFO ordering, and busy containers.

## Module formats

| Format | Entry                  | Use                                                |
| ------ | ---------------------- | -------------------------------------------------- |
| ESM    | `dist/es/ns.es.js`     | `import { useNs } from 'nanosplash'`               |
| CJS    | `dist/cjs/ns.cjs.js`   | `const { useNs } = require('nanosplash')`          |
| IIFE   | `dist/iife/ns.iife.js` | `<script>` tag from unpkg or jsDelivr, `window.ns` |

Types ship in the package, so editors pick them up automatically.

## Contributing

Found a bug or want a feature? [Open an issue](https://github.com/isakhauge/nanosplash/issues) or send a pull request.

## License

[MIT](./LICENSE) © Isak Hauge
