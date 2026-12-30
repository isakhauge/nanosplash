<h3 align="center">
  <br><br>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/nanosplash-logo-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/nanosplash-logo-light.svg" width="160" alt="Nanosplash">
  </picture>
  <br><br>
</h3>

<p align="center">A loading screen in 1.4 kB, for a whole page or a single element.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/v/nanosplash?style=plastic&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/nanosplash"><img src="https://img.shields.io/npm/dw/nanosplash?style=plastic&label=downloads" alt="npm downloads per week"></a>
  <a href="https://bundlejs.com/?q=nanosplash"><img src="https://img.shields.io/bundlejs/size/nanosplash?style=plastic&label=gzipped" alt="bundle size, minified and gzipped"></a>
  <a href="https://github.com/isakhauge/nanosplash/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/isakhauge/nanosplash/ci.yml?style=plastic&branch=main&label=CI" alt="CI status"></a>
  <a href="https://coveralls.io/github/isakhauge/nanosplash?branch=main"><img src="https://img.shields.io/coverallsCoverage/github/isakhauge/nanosplash?style=plastic&branch=main" alt="Coverage status"></a>
  <a href="./types/global.d.ts"><img src="https://img.shields.io/badge/TypeScript-ready-3178c6?style=plastic&logo=typescript&logoColor=white" alt="TypeScript ready"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/isakhauge/nanosplash?style=plastic&color=green" alt="MIT license"></a>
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
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-size-light.svg" width="360" alt="Size. It’s tiny. 1.4 kB gzipped. Your bundle won’t notice.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-dependencies-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-dependencies-light.svg" width="360" alt="Dependencies. Safe by design. Zero dependencies. Nothing else gets installed.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-api-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-api-light.svg" width="360" alt="API. Show. Hide. Two functions. You already know them.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-scope-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-scope-light.svg" width="360" alt="Scope. Cover anything. Block the whole page, or just the part that’s loading.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-jobs-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-jobs-light.svg" width="360" alt="Async work. Hides itself. Hand it your async work. It labels each step, then leaves.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-timing-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-timing-light.svg" width="360" alt="Timing. No flicker. Fast work shows no spinner. One setting turns it on.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-theming-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-theming-light.svg" width="360" alt="Styling. Looks like yours. Dark mode is built in. CSS variables do the rest.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-accessibility-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-accessibility-light.svg" width="360" alt="Accessibility. Built for everyone. Screen readers announce it. It respects reduced motion.">
  </picture>
  <picture>
    <source srcset="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-compatibility-dark.svg" media="(prefers-color-scheme: dark)">
    <img src="https://raw.githubusercontent.com/isakhauge/nanosplash/main/assets/card-compatibility-light.svg" width="360" alt="Compatibility. Fits any stack. Any framework, or none at all. TypeScript types included.">
  </picture>
</p>

Works with React, Vue, Svelte, Angular and plain JavaScript.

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

Nanosplash ships light and dark defaults that follow the system setting. It also works with Tailwind's `dark` class: a `dark` or `light` class on any parent element picks the defaults, and `data-theme="light|dark"` on the root element wins over both. The defaults apply only where you set nothing, so any value of yours wins regardless of load order.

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
| `--ns-ring-color`   | 18% of `--ns-color`             | The ring behind the arc               |
| `--ns-size`         | `20px`                          | Base size; the spinner scales from it |
| `--ns-font`         | `'Inter', 'Helvetica', 'Arial'` | Label font stack                      |
| `--ns-weight`       | `400`                           | Label font weight                     |
| `--ns-bg`           | `rgba(255, 255, 255, 0.9)`      | Overlay background                    |
| `--ns-blur`         | `blur(5px)`                     | Backdrop blur                         |
| `--ns-shadow-color` | `rgba(0, 0, 0, 0.25)`           | Text and spinner shadow               |
| `--ns-z-index`      | `9999999999`                    | Overlay z-index                       |

The ring takes any color as you write it. Use `transparent` to remove it:

```css
:root {
  --ns-ring-color: gold; /* another color */
}

#dashboard {
  --ns-ring-color: transparent; /* no ring */
}
```

### Apps that only add and remove `dark`

Many Tailwind apps set no class in light mode, as in the example in Tailwind's docs. The splash then follows the system, so it can be dark on a light page. Add this line to your CSS, outside any `@layer`:

```css
html .ns {
  color-scheme: light;
}
```

The splash is now light unless the page says dark, and no longer follows the system. You do not need the line if your app sets `light` or `dark`, as the shadcn/ui theme code for Vite does.

## Accessibility

- The splash has `role="status"` and `aria-live="polite"`, so the label is announced when it appears or changes.
- The host container gets `aria-busy="true"` while a splash is active and loses it on hide.
- Under `prefers-reduced-motion: reduce`, fades and movement are disabled, and the spinner turns twelve times slower.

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
