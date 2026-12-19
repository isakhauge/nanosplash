/**
 * Remove comments, whitespace and other characters that mean nothing, and
 * keep every declaration and its order. Vite's CSS minifier would reorder
 * them, which compresses worse. Not a general minifier: it fits ns.css.
 */
export const compactCss = (css: string): string =>
  css
    .replace(/\/\*[^]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,>]) ?/g, '$1')
    .replace(/([:(]) /g, '$1')
    .replace(/ \)/g, ')')
    .replace(/;}/g, '}')
    .replace(/='(\w+)'/g, '=$1')
    .replace(/\b0\./g, '.')
    .trim()
