# PROTOTYPE: how should a splash enter, change label and hide?

Throwaway code for https://github.com/isakhauge/nanosplash/issues/71. Never merge it.

Set up `$TOOLS` as described in `../state-model/README.md`. `$OLD` is the published 4.2.2 `dist/iife/ns.iife.js`.

```sh
node prototypes/motion/build.mjs "$TOOLS"
node prototypes/motion/page.mjs "$OLD" && open prototypes/motion/out/index.html
```
