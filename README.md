<h1 align="center">Nanosplash</h1>

<p align="center">A loading screen in 1.3 kB, for a whole page or a single element.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/v/nanosplash?label=npm&style=flat-square&labelColor=171717&color=525252" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/dw/nanosplash?style=flat-square&labelColor=171717&color=525252" alt="npm downloads per week"></a>
  <a href="https://bundlejs.com/?q=nanosplash"><img src="https://img.shields.io/bundlejs/size/nanosplash?label=gzipped&style=flat-square&labelColor=171717&color=525252" alt="bundle size, minified and gzipped"></a>
  <a href="https://github.com/isakhauge/nanosplash/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/isakhauge/nanosplash/ci.yml?branch=main&label=CI&style=flat-square&labelColor=171717&color=525252" alt="CI status"></a>
  <a href="https://coveralls.io/github/isakhauge/nanosplash?branch=main"><img src="https://img.shields.io/coverallsCoverage/github/isakhauge/nanosplash?branch=main&style=flat-square&labelColor=171717&color=525252" alt="Coverage status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/isakhauge/nanosplash?style=flat-square&labelColor=171717&color=525252" alt="MIT license"></a>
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

Nanosplash covers your page, or any element on it, while your code works. Then it gets out of the way.

## Why Nanosplash

<p align="center">
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-size-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-size-light.svg" width="32%" alt="Size. It’s tiny. 1.3 kB gzipped. Your bundle won’t notice.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-dependencies-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-dependencies-light.svg" width="32%" alt="Dependencies. Safe by design. Zero dependencies. Nothing else gets installed.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-api-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-api-light.svg" width="32%" alt="API. Show. Hide. Two functions. You already know them.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-scope-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-scope-light.svg" width="32%" alt="Scope. Cover anything. Block the whole page, or just the part that’s loading.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-jobs-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-jobs-light.svg" width="32%" alt="Async work. Hides itself. Hand it your async work. It labels each step, then leaves.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-timing-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-timing-light.svg" width="32%" alt="Timing. No flicker. Fast work shows no spinner. One setting turns it on.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-theming-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-theming-light.svg" width="32%" alt="Styling. Looks like yours. Dark mode is built in. CSS variables do the rest.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-accessibility-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-accessibility-light.svg" width="32%" alt="Accessibility. Built for everyone. Screen readers announce it. It respects reduced motion.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-compatibility-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-compatibility-light.svg" width="32%" alt="Compatibility. Fits any stack. Any framework, or none at all. TypeScript types included.">
  </picture>
</p>

- **~1.3 kB gzipped.** Smaller than most icons. Nothing else to ship.
- **Zero dependencies.** Plain TypeScript, plain CSS. Each splash brings its styles and takes them along.
- **Framework-agnostic.** Works in vanilla JS, React, Vue, Svelte, Angular, or any plain `<script>` tag.
- **Two-function API.** `show()` and `hide()`. Nothing to learn, nothing to configure.
- **Fullscreen or scoped.** Overlay the whole page or any element you pass in, by selector or reference.
- **Labeled async jobs.** Hand `show()` your promises. The label updates per step and the splash hides itself when done.
- **Anti-flicker timing.** Optional [`showDelay` and `minDuration`](#anti-flicker-timing) so fast requests never blink a spinner.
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
| `--ns-color`        | `#0a0a0a`, dark mode `#fafafa`  | Spinner and text color                |
| `--ns-size`         | `20px`                          | Base size; the spinner scales from it |
| `--ns-font`         | `'Inter', 'Helvetica', 'Arial'` | Label font stack                      |
| `--ns-weight`       | `400`                           | Label font weight                     |
| `--ns-bg`           | `rgba(255, 255, 255, 0.9)`      | Overlay background                    |
| `--ns-blur`         | `blur(5px)`                     | Backdrop blur                         |
| `--ns-shadow-color` | `rgba(0, 0, 0, 0.25)`           | Text and spinner shadow               |
| `--ns-z-index`      | `9999999999`                    | Overlay z-index                       |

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
