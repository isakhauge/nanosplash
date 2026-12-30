// Runs in the browser, after the CDN bundle. Writes its results to the title.

// For apps that only add and remove `dark`, as written in the README
const LINE = 'html .ns { color-scheme: light; }'
const system = matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light'
const root = document.documentElement
const results = []

/** The colors a splash gets where nothing but `scheme` decides them. */
const reference = (scheme) => {
  const el = document.createElement('div')
  el.style = `color-scheme:${scheme};color:light-dark(#0a0a0a,#fafafa);background-color:light-dark(#ffffffe6,#09090bd9)`
  document.body.append(el)
  const colors = read(el)
  el.remove()
  return colors
}

const read = (el) => {
  const { color, backgroundColor } = getComputedStyle(el)
  return `${color} on ${backgroundColor}`
}

/**
 * @param name - What the case shows
 * @param expected - 'light', 'dark', or the colors themselves
 * @param page - Classes for <html>, <body> and two elements inside each other,
 * the data-theme of <html>, and CSS of the page before or after the splash
 */
const check = (name, expected, page = {}) => {
  const { html = '', body = '', outer = '', inner = '' } = page
  root.className = html
  document.body.className = body
  if (page.theme) root.dataset.theme = page.theme
  document.body.innerHTML = `<div class="${outer}"><p class="${inner}"></p></div>`

  const before = document.createElement('style')
  before.textContent = page.before ?? ''
  document.head.append(before)
  // Over the whole page, unless the case is about an element inside it
  const host = outer || inner ? document.querySelector('p') : document.body
  ns.show('Loading', host)
  const after = document.createElement('style')
  after.textContent = page.after ?? ''
  document.body.append(after)

  const actual = read(host.querySelector('.ns'))
  results.push({
    name,
    actual,
    expected: /^(light|dark)$/.test(expected) ? reference(expected) : expected,
  })
  host.querySelector('.ns').remove()
  before.remove()
  delete root.dataset.theme
}

/** What a browser makes of a stroke color inside a splash. */
const paint = (stroke, color, scheme = system) => {
  const el = document.createElement('div')
  el.innerHTML = '<svg><circle></svg>'
  el.style = `color-scheme:${scheme};color:${color};stroke:${stroke}`
  document.body.append(el)
  const value = getComputedStyle(el.querySelector('circle')).stroke
  el.remove()
  return value
}
const TEXT = 'light-dark(#0a0a0a,#fafafa)'
const FAINT = 'color-mix(in srgb,currentColor 18%,transparent)'

/**
 * The colors of the ring and the arc.
 *
 * @param ring - The expected color of the ring
 * @param page - `color` is the expected color of the arc, `scheme` the theme
 * the splash is in, `css` the CSS of the page, `on` the attributes of a parent
 */
const checkRing = (name, ring, page = {}) => {
  const { color = TEXT, scheme = system, css = '', on = '' } = page
  root.className = ''
  if (page.theme) root.dataset.theme = page.theme
  document.body.innerHTML = `<style>${css}</style><div ${on}><p></p></div>`
  ns.show('Loading', document.querySelector('p'))
  const circles = document.querySelectorAll('.ns circle')
  results.push({
    name: `ring: ${name}`,
    actual: [...circles].map((el) => getComputedStyle(el).stroke).join(' | '),
    expected: [ring, 'currentColor']
      .map((value) => paint(value, color, scheme))
      .join(' | '),
  })
  document.querySelector('.ns').remove()
  delete root.dataset.theme
}

/** The spinner at a point in time, or `none` for a part that does not move. */
const checkMotion = () => {
  ns.show('Loading', document.body)
  const at = (selector, time, property) => {
    const el = document.querySelector(selector)
    const animation = el
      ?.getAnimations()
      .find(({ animationName }) => animationName)
    if (!animation) return 'none'
    animation.pause()
    animation.currentTime = time
    // WebKit answers 16.759999 for 16.76
    return getComputedStyle(el)
      [property].replaceAll('px', '')
      .replace(/\d+\.\d+/g, (number) => +(+number).toFixed(3))
  }
  // Everything takes 12 seconds under reduced motion
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const [turn, grow] = calm ? [12000, 12000] : [1000, 1200]
  const [ring, arc] = document.querySelectorAll('.ns circle')
  const push = (name, actual, expected) =>
    results.push({ name: `spinner: ${name}`, actual: `${actual}`, expected })
  push('half a turn', at('.ns i', turn / 2, 'rotate'), '180deg')
  push('a turn ends where it began', at('.ns i', turn, 'rotate'), '0deg')
  for (const [name, time, dash] of [
    ['shortest arc', 0, '7.82, 25'],
    ['longest arc', grow, '16.76, 25'],
    ['shortest arc again', 2 * grow, '7.82, 25'],
  ])
    push(name, at('.ns svg', time, 'strokeDasharray'), dash)
  const gaps = ring && parseFloat(getComputedStyle(ring).strokeDasharray)
  push('the ring has no gap', gaps, '0')
  push('ring and arc are as wide', ring && arc && widths(ring, arc), '2, 2')
  // Firefox on Windows chops a ring that touches the border of its turning svg
  const room = ring && roomAround(ring)
  push('the ring has room around it', room >= 0.5 || room, 'true')
  document.querySelector('.ns').remove()
}
const widths = (...els) =>
  els.map((el) => parseFloat(getComputedStyle(el).strokeWidth)).join(', ')

/** The least room between a circle and the border of its svg, in svg units. */
const roomAround = (circle) => {
  const { x, y, width, height } = circle.ownerSVGElement.viewBox.baseVal
  const reach = circle.r.baseVal.value + parseFloat(widths(circle)) / 2
  return Math.min(-x, -y, x + width, y + height) - reach
}

addEventListener('load', () => {
  checkMotion()
  checkRing('18% of the text color', FAINT)
  checkRing('follows --ns-color alone', FAINT, {
    css: ':root { --ns-color: #ff6347 }',
    color: '#ff6347',
  })
  checkRing('a solid color stays solid', '#daa520', {
    css: ':root { --ns-ring-color: #daa520 }',
  })
  checkRing('transparent removes it', 'transparent', {
    css: ':root { --ns-ring-color: transparent }',
  })
  checkRing('set on a parent', '#daa520', {
    on: 'style="--ns-ring-color: #daa520"',
  })
  const pair = '--ns-ring-color: light-dark(#010203, #040506)'
  const themes = `.light, [data-theme=light] { --ns-ring-color: #010203 }
    .dark, [data-theme=dark] { --ns-ring-color: #040506 }`
  const media = `:root { --ns-ring-color: #010203 }
    @media (prefers-color-scheme: dark) { :root { --ns-ring-color: #040506 } }`
  const own = { light: '#010203', dark: '#040506' }
  checkRing('its own color for the system', own[system], { css: media })
  checkRing('light-dark() on the root', own[system], {
    css: `:root { ${pair} }`,
  })
  for (const scheme of ['light', 'dark']) {
    const on = `class="${scheme}"`
    checkRing(`${scheme} class`, own[scheme], { css: themes, on, scheme })
    checkRing(`data-theme=${scheme}`, own[scheme], {
      css: themes,
      theme: scheme,
      scheme,
    })
    checkRing(`light-dark() in a ${scheme} class`, own[scheme], {
      css: `:root { ${pair} }`,
      on,
      scheme,
    })
  }

  check('no class follows the system', system)

  for (const scheme of ['dark', 'light']) {
    const other = scheme === 'dark' ? 'light' : 'dark'
    for (const place of ['html', 'body', 'outer', 'inner'])
      check(`${scheme} on ${place}`, scheme, { [place]: scheme })
    check(`data-theme=${scheme} alone`, scheme, { theme: scheme })
    for (const place of ['html', 'body', 'outer', 'inner'])
      check(`data-theme=${scheme} wins over ${other} on ${place}`, scheme, {
        theme: scheme,
        [place]: other,
      })
    // As in Tailwind, where dark: applies anywhere inside a dark element
    check(`${scheme} element in a ${other} page`, 'dark', {
      html: other,
      outer: scheme,
    })
    check(`page color wins over ${scheme}`, 'rgb(1, 2, 3) on rgb(4, 5, 6)', {
      html: scheme,
      before: ':root { --ns-color: #010203; --ns-bg: #040506 }',
    })
  }

  // It must not depend on which style comes first in the page
  for (const order of ['before', 'after']) {
    const line = { [order]: LINE }
    check(`the line ${order}: no class is light`, 'light', line)
    for (const place of ['html', 'body', 'outer', 'inner'])
      check(`the line ${order}: dark on ${place}`, 'dark', {
        ...line,
        [place]: 'dark',
      })
    check(`the line ${order}: data-theme=dark`, 'dark', {
      ...line,
      theme: 'dark',
    })
  }

  document.title = encodeURIComponent(JSON.stringify({ seen: system, results }))
})
