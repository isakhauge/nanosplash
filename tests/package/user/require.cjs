const { useNs } = require('nanosplash')

const ns = useNs()
ns.show('Loading')
console.log(ns.version, document.querySelector('.ns > div').textContent)
