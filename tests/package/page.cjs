// Gives Node a page to show a splash on. Loaded before each user file.
const { JSDOM } = require('jsdom')

const { window } = new JSDOM('', { runScripts: 'outside-only' })
globalThis.window = window
globalThis.document = window.document
