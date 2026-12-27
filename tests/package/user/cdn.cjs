const { readFileSync } = require('node:fs')

// The file that unpkg and jsDelivr serve, run as a classic script
const home = './node_modules/nanosplash/'
const { unpkg } = JSON.parse(readFileSync(home + 'package.json', 'utf8'))
window.eval(readFileSync(home + unpkg, 'utf8'))

window.addEventListener('load', () => {
  window.ns.show('Loading')
  console.log(
    window.ns.version,
    document.querySelector('.ns > div').textContent,
  )
})
