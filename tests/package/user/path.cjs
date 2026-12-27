const { useNs } = require('./node_modules/nanosplash/dist/cjs/ns.cjs.js')

const ns = useNs()
ns.show('Loading')
console.log(ns.version, document.querySelector('.ns > div').textContent)
