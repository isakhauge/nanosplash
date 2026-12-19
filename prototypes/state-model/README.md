# PROTOTYPE: which state and DOM model is smallest?

Throwaway code for https://github.com/isakhauge/nanosplash/issues/72. Never merge it.

The spinner, motion and stylesheet are simple stand-ins, identical in every model.

```sh
bun install --frozen-lockfile
TOOLS=$(mktemp -d) && (cd "$TOOLS" && echo '{"private":true}' > package.json && bun add terser@5.51.4)
node prototypes/state-model/build.mjs "$TOOLS"   # sizes
node prototypes/state-model/check.mjs            # behaviour, in headless Chrome
```

`gen.mjs` holds the models, `css.mjs` the stand-in stylesheet. `check.mjs` accepts a published `ns.cjs.js` as a control.
