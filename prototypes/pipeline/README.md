# PROTOTYPE: which build pipeline should produce the bundles?

Throwaway code for https://github.com/isakhauge/nanosplash/issues/74. Never merge it.

`$TOOLS` is a folder outside the repository with `terser` and `@swc/core` installed.

```sh
node prototypes/pipeline/golf.mjs "$TOOLS"    # each source shortening, and the minifiers
node prototypes/pipeline/order.mjs "$TOOLS"   # final source, and the search for the best text order
```
