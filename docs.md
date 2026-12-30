# Nanosplash API Documentation

Nanosplash is a lightweight, non-blocking loading indicator. It can be displayed globally over the document body or scoped inside any specific container element. Multiple instances can exist simultaneously, each tracked by a unique ID.

---

## Installation

```bash
npm install nanosplash
```

Or via CDN, no build step:

```html
<script src="https://unpkg.com/nanosplash/dist/iife/ns.iife.js"></script>
```

The script creates one API instance and exposes it as `window.ns` when the page's `load` event fires:

```html
<script>
  addEventListener('load', () => ns.show('Loading…'))
</script>
```

`useNs` and its [anti-flicker timing](#anti-flicker-timing) options are only available in the npm package.

### Supported browsers

Chrome and Edge 125, Firefox 127, Safari 17.5, and later versions.

---

## `useNs(options?)`

The sole entry point for the Nanosplash API. Call this function to obtain an API object exposing `show`, `hide`, and `version`.

Creating the API does not modify the DOM. Each splash brings its own styles and takes them along when it is hidden.

Anti-flicker timing, available in the npm package, is configured here — once, for the whole API instance — so every splash behaves consistently. See [Anti-Flicker Timing](#anti-flicker-timing).

```ts
const ns = useNs()

// With anti-flicker timing applied to every splash
const ns = useNs({ showDelay: 150, minDuration: 400 })
```

**Parameters**

| Parameter | Type        | Required | Description                                                                              |
| --------- | ----------- | -------- | ---------------------------------------------------------------------------------------- |
| `options` | `NsOptions` | No       | Configuration (anti-flicker timing) applied to every splash shown through this instance. |

**Returns:** `INanosplash`

---

## API Reference

### `show(text?, inside?)`

Displays a loading indicator — or runs async **jobs** under one. The behavior depends on the first argument:

| First argument          | Behavior                                                                                | Returns                                         |
| ----------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Plain text (or nothing) | Shows a splash; hide it yourself.                                                       | `int \| null` (the `nsId`)                      |
| One `[label, job]` pair | Shows a splash with the label, runs the job, auto-hides when it settles.                | `Promise` of the job's result                   |
| Array of pairs          | Runs the jobs **sequentially** under one splash, updating the label as each job starts. | `Promise` of a typed tuple of results, in order |

A **job** is a thunk returning a promise — `() => Promise<T>` — so the splash is guaranteed to be visible before the work starts.

If the target container already contains a Nanosplash instance, that instance is **recycled** — its text is updated rather than creating a duplicate. If no container is specified, the indicator overlays the whole viewport without disturbing the page's scroll position.

**Signatures**

```ts
show(label?: NsLabel, inside?: ElementRef): int | null
show<T>(job: NsLabeledJob<T>, inside?: ElementRef): Promise<Awaited<T>>
show<Jobs extends readonly NsLabeledJob<unknown>[]>(
  jobs: readonly [...Jobs],
  inside?: ElementRef
): Promise<NsJobResults<Jobs>> // tuple of each job's result, in order
```

**Parameters**

| Parameter                | Type          | Required | Description                                                                                                             |
| ------------------------ | ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `label` / `job` / `jobs` | `NsShowInput` | No       | A label (falsy for spinner only), a `[label, job]` labeled job, or an array of labeled jobs.                            |
| `inside`                 | `ElementRef`  | No       | The target container. Accepts an `Element`, a CSS selector string, or an element ref. Omit to target the document body. |

**Returns**

Plain text: the numeric `nsId` of the displayed instance, or `null` if the supplied container reference could not be resolved. Store this value to later target this specific instance with `hide()`.

Job overloads: a promise resolving with the job result(s). Rejections propagate after the splash is hidden. If the container cannot be resolved, the jobs still run — just without a splash.

**Examples**

```ts
// Full-page spinner with no text
ns.show()

// Full-page spinner with a label
ns.show('Loading…')

// Scoped to a container element via CSS selector
ns.show('Fetching data…', '#dashboard')

// Scoped to a container element via Element reference
const container = document.querySelector('.card')
ns.show('Please wait', container)

// Store the ID to hide this specific instance later
const id = ns.show('Saving…', '#form-panel')

// One job: splash lives exactly as long as the work
const user = await ns.show(['Loading user…', () => fetchUser()])

// A sequence of labeled jobs under one splash — label updates per step,
// results come back as a typed tuple in order: [User, Post[], boolean]
const [user, posts, ok] = await ns.show(
  [
    ['Loading user…', () => fetchUser()],
    ['Loading posts…', () => fetchPosts()],
    ['Verifying…', () => verify()],
  ],
  '#dashboard',
)
```

**Job sequence semantics**

- Jobs run one at a time, in the given order; the splash label updates as each job starts.
- One splash element is reused for the whole sequence (no flicker between steps).
- **Fail fast:** on the first rejection the splash is hidden, the error propagates, and later jobs never start.
- A pair with empty text (`''`, `null`, `undefined`) shows the spinner only — standard Nanosplash behavior.
- An empty array resolves `[]` without showing a splash.
- Hook-level anti-flicker timing (`showDelay`, `minDuration`) applies to job splashes like any other.

---

### `hide(id?)`

Removes one or all active Nanosplash instances from the DOM and clears `aria-busy` on their containers.

**Signature**

```ts
hide(id?: int | '*'): void
```

**Parameters**

| Parameter | Type           | Required | Description                                                   |
| --------- | -------------- | -------- | ------------------------------------------------------------- |
| `id`      | `int` \| `'*'` | No       | Controls which instance to remove. See behaviour table below. |

**Behaviour by argument**

| Value                 | Effect                                                        |
| --------------------- | ------------------------------------------------------------- |
| Omitted / `undefined` | Removes the **oldest** active instance (FIFO order).          |
| `number`              | Removes the instance whose `nsId` matches the provided value. |
| `'*'`                 | Removes **all** active instances from the DOM.                |

If the target instance was shown with `minDuration` and has not been visible long enough, removal is deferred until the minimum has elapsed. An instance still inside its `showDelay` window is removed immediately and never becomes visible.

A visible splash fades out (300 ms) before it is removed. While fading out it counts as pending removal (skipped by FIFO `hide()`); a `show()` on the same container cancels the fade and recycles it. Under `prefers-reduced-motion: reduce`, or where the Web Animations API is unavailable, removal is immediate.

**Examples**

```ts
// Remove the oldest active instance
ns.hide()

// Remove a specific instance by the ID returned from show()
const id = ns.show('Processing…')
ns.hide(id)

// Remove all active instances at once
ns.hide('*')
```

---

### `version`

A read-only string containing the current Nanosplash version, derived from `package.json` at build time.

**Type:** `string`

```ts
console.log(ns.version) // e.g. "1.4.2"
```

---

## Concepts

### Instance IDs

Every call to `show()` that creates a new instance assigns it a unique numeric ID (`nsId`) from an internal monotonic counter. This ID is returned by `show()` and can be passed to `hide()` to remove that exact instance, which is especially useful when multiple loaders are active simultaneously.

```ts
const pageId = ns.show('Loading page…')
const widgetId = ns.show('Refreshing widget…', '#widget')

// Hide only the widget loader, leave the page loader active
ns.hide(widgetId)

// Hide the page loader when done
ns.hide(pageId)
```

### Instance Recycling

When `show()` is called with a container that already holds an active Nanosplash, a new element is **not** created. Instead, the existing instance is reused and its text is updated. This prevents stacking duplicate spinners inside the same container.

```ts
ns.show('Step 1…', '#panel')
ns.show('Step 2…', '#panel') // Updates the text; does not create a second spinner
```

A new label is written at once, then the spinner and label rise into place together while fading in (300 ms). The spinner element is kept, so it keeps turning without restarting. This is what a sequence of labeled jobs looks like between steps. Several quick changes always end on the latest label. An unchanged label does not re-animate, the change is not subject to `showDelay`, and under `prefers-reduced-motion: reduce` (or where the Web Animations API is unavailable) the swap is instant.

### FIFO Queue

All active instances are internally ordered by their creation timestamp. When `hide()` is called without arguments, it always removes the oldest instance first, enabling a natural first-in, first-out dismissal pattern for sequenced operations.

### Body-Level Positioning

When no container is provided, Nanosplash attaches to the document body, but the overlay itself is pinned to the viewport (`position: fixed`) rather than the document. `body` is never taken out of normal flow, so showing or hiding a full-page splash never disturbs `window.scrollY`.

### Busy Containers

The container of a splash gets `aria-busy="true"` while the splash is up, and nothing else: no class and no inline style. To style a busy container, select the attribute:

```css
#dashboard[aria-busy='true'] {
  min-height: 12rem;
}
```

A container without a `position` of its own is `relative` while it holds a splash. A position that your CSS sets is left alone.

### Anti-Flicker Timing

`useNs()` accepts an optional `NsOptions` object. It applies to **every** splash shown through the returned API instance, so visual behavior stays consistent across your app:

```ts
interface NsOptions {
  showDelay?: number // ms to stay invisible after show()
  minDuration?: number // minimum ms visible once shown
}
```

These options are available in the npm package. The CDN script always shows and hides without them.

- **`showDelay`** — the splash is inserted immediately (IDs, recycling, and FIFO behave as usual) but stays invisible for the given number of milliseconds. If it is hidden before the delay elapses, it is removed without ever becoming visible. This prevents a flash of spinner on operations that finish quickly.
- **`minDuration`** — once visible, the splash stays on screen at least this long. A `hide()` call arriving earlier is deferred until the minimum has passed. This prevents a barely-visible blink.

Combining both gives the classic anti-flicker pattern:

```ts
const ns = useNs({ showDelay: 150, minDuration: 400 })
ns.show('Loading…') // every splash now uses the same timing
```

### Accessibility

Every Nanosplash element is announced politely to assistive technology:

- The splash element has `role="status"` and `aria-live="polite"`, so the text label is read aloud when it appears or changes.
- The spinner SVG is `aria-hidden="true"`.
- The host container gets `aria-busy="true"` while a splash is active, removed on hide.
- Under `prefers-reduced-motion: reduce`, fades and movement are disabled, and the spinner moves far slower: one turn takes 12 seconds instead of one, and the arc grows and shrinks ten times slower.

### Theming

Nanosplash never sets a `--ns-*` property itself. The defaults apply only where you set nothing, so any value of yours wins, regardless of stylesheet load order. This also means that a default cannot be read from the page with `getComputedStyle`. Set properties globally on `:root` or per container:

```css
:root {
  --ns-color: tomato; /* spinner + text color (default: #0a0a0a, dark: #fafafa) */
  --ns-ring-color: gold; /* ring behind the arc (default: 18% of --ns-color) */
  --ns-size: 24px; /* base size; spinner scales from it (default: 20px) */
  --ns-font: 'Inter', 'Helvetica'; /* text font stack */
  --ns-weight: 500; /* text font weight (default: 400) */
  --ns-bg: rgba(
    0,
    0,
    0,
    0.8
  ); /* overlay background (default: rgba(255,255,255,0.9), dark: rgba(9,9,11,0.85)) */
  --ns-shadow-color: transparent; /* text + spinner shadow (default: rgba(0,0,0,0.25), dark: rgba(255,255,255,0.35)) */
  --ns-z-index: 100; /* overlay z-index (default: 9999999999) */
  --ns-blur: blur(2px); /* backdrop blur (default: blur(5px)) */
}

/* Scoped: theme only the loaders inside one panel */
#dashboard {
  --ns-color: white;
  --ns-bg: rgba(0, 0, 0, 0.6);
}
```

#### The ring

The spinner is an arc on a ring. The arc has the color of the text, `--ns-color`. The ring is 18% of that color, until you set `--ns-ring-color`. Your color is used as written, so a solid color comes out solid, and the arc does not change.

```css
/* Another color, in light and in dark */
:root {
  --ns-ring-color: light-dark(gold, saddlebrown);
}

/* No ring */
#dashboard {
  --ns-ring-color: transparent;
}
```

`light-dark()` picks the side the splash itself uses, see below.

#### Light and dark

The page chooses the light or the dark defaults. The first of these that applies wins:

1. `data-theme="light"` or `data-theme="dark"` on the root element.
2. A `dark` class on any parent element of the splash.
3. A `light` class on any parent element of the splash.
4. The system setting, `prefers-color-scheme`.

This works with Tailwind's `dark` class. A `light` element inside a `dark` one stays dark, as Tailwind's `dark:` styles do there.

Many Tailwind apps only add and remove `dark`, and set no class in light mode. The splash cannot tell such a page from one without a theme, so it follows the system and can be dark on a light page. Add this line to your CSS:

```css
html .ns {
  color-scheme: light;
}
```

It replaces the system setting in step 4 with light: the splash is light unless the page says dark, and no longer follows the system. It works before or after the splash's own style, but not inside an `@layer`, because styles outside layers win over it.

You do not need the line if your app always sets `light` or `dark`, as the shadcn/ui theme code for Vite does, or if its theme only follows the system.
