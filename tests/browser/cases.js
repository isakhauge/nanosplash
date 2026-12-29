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

addEventListener('load', () => {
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
