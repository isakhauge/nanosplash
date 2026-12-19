# PROTOTYPE: which spinner design should we use?

Throwaway code for https://github.com/isakhauge/nanosplash/issues/70. Never merge it.

Set up `$TOOLS` as described in `../state-model/README.md`. `$OLD` is the published 4.2.2 `dist/iife/ns.iife.js`.

```sh
node prototypes/spinner/build.mjs "$TOOLS" "$OLD"
open prototypes/spinner/out/index.html
```
