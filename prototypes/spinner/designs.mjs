// PROTOTYPE. Each design: markup of the spinner, its CSS, and its reduced-motion CSS.
const S = '0 0 .07rem var(--ns-shadow-color,light-dark(#00000040,#ffffff59))'
const drop = `filter:drop-shadow(${S});`
// r=3.5 makes the circumference 21.99, so the dash pattern (sum 22) closes without a seam
const svg = '<svg class=nss viewBox="-4 -4 8 8" aria-hidden=true><circle r=3.5 /></svg>'
const arc = `.nss{width:.9em;${drop}fill:none;stroke:currentColor;`
const grow = '@keyframes nsd{50%{stroke-dasharray:16 6}to{stroke-dashoffset:-44}}'
export const designs = {
  dot: { title: 'Pulsing dot', note: 'The stand-in so far.', html: '<div class=nss></div>',
    css: `.nss{width:.9em;aspect-ratio:1;border-radius:50%;background:currentColor;box-shadow:${S};animation:nsf 1s infinite alternate}`, reduced: '.nss{animation-duration:4s}' },
  ring: { title: 'Pulsing ring', note: 'A still ring that fades in and out. No SVG.', html: '<div class=nss></div>',
    css: `.nss{width:.6em;aspect-ratio:1;border-radius:50%;border:.15em solid;${drop}animation:nsf 1s infinite alternate}`, reduced: '.nss{animation-duration:4s}' },
  dots: { title: 'Three dots', note: 'Light runs from left to right.', html: '<div class=nss><i></i><i></i><i></i></div>',
    css: `.nss{display:flex;gap:.2em}.nss i{width:.3em;aspect-ratio:1;border-radius:50%;background:currentColor;box-shadow:${S};animation:nsf .6s infinite alternate}.nss :nth-child(2){animation-delay:.2s}.nss :nth-child(3){animation-delay:.4s}`, reduced: '.nss i{animation-duration:4s}' },
  cursor: { title: 'Blinking cursor', note: 'Like a text cursor in a terminal.', html: '<div class=nss></div>',
    css: `.nss{width:.5em;height:1em;background:currentColor;box-shadow:${S};animation:nsf .6s infinite alternate}`, reduced: '.nss{animation-duration:4s}' },
  arc: { title: 'Solid arc', note: 'An arc of fixed length travels around a circle. Flat ends.', html: svg,
    css: `@keyframes nsd{to{stroke-dashoffset:-22}}${arc}stroke-dasharray:16 6;animation:nsd 1s linear infinite}`, reduced: '.nss{animation-duration:6s}' },
  grow: { title: 'Growing arc, flat ends', note: 'The arc grows and shrinks on its way. Same motion idea as 4.2.2.', html: svg,
    css: `${grow}${arc}stroke-dasharray:1 21;animation:nsd 2s linear infinite}`, reduced: '.nss{animation-duration:12s}' },
  growRound: { title: 'Growing arc, round ends', note: 'Closest to 4.2.2.', html: svg,
    css: `${grow}${arc}stroke-linecap:round;stroke-dasharray:1 21;animation:nsd 2s linear infinite}`, reduced: '.nss{animation-duration:12s}' },
}
// Stylesheet chosen in #73, around the spinner
export const sheet = (d) => `@keyframes nsf{0%{opacity:0}}:where(:has(>.ns)){position:relative}.ns{position:absolute;inset:0;z-index:var(--ns-z-index,9999999999);display:flex;place-content:center;place-items:center;gap:.9em;background:var(--ns-bg,light-dark(#ffffffe6,#09090bd9));-webkit-backdrop-filter:var(--ns-blur,blur(5px));backdrop-filter:var(--ns-blur,blur(5px));border-radius:inherit;color:var(--ns-color,light-dark(DarkSlateGray,#fafafa));font:var(--ns-weight,400) var(--ns-size,20px) var(--ns-font,Inter,Helvetica,Arial),sans-serif;text-shadow:${S};color-scheme:light dark;animation:nsf .2s backwards}:root[data-theme=light] .ns{color-scheme:light}:root[data-theme=dark] .ns{color-scheme:dark}body>.ns{position:fixed}.nst{max-width:min(40rem,80% - .9em);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.nst:empty{display:none}${d.css}@media (prefers-reduced-motion:reduce){.ns{animation-duration:0s}${d.reduced}}`
