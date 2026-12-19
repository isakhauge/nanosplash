# PROTOTYPE: do the chosen designs meet the budget together?

Throwaway branch for https://github.com/isakhauge/nanosplash/issues/75. Never merge it.

Unlike the earlier prototypes, this one changes the real `src`, `tests` and `vite.config.ts`.

Build each format with the `entry` and `format` values from `package.json`, one after the other. `$OUT` is a folder that holds the three bundles, and `$PW` a folder with Playwright installed.

```sh
OUT="$OUT" node prototypes/state-model/check.mjs                            # 29 behaviour checks in Chrome
OUT="$OUT" PW="$PW" BROWSER=firefox node prototypes/state-model/check.mjs   # or webkit, chromium
OUT="$OUT" BROWSER=url node prototypes/state-model/check.mjs                # prints an address for any browser
PW="$PW" SHOTS=<folder> node prototypes/combined.mjs "$OUT/ns.iife.js" "$OUT/ns.cjs.js"
node prototypes/compare.mjs <published ns.iife.js> "$OUT/ns.iife.js"        # side by side page
```

Set `EXE` to run another browser version. `docs.md`, `README.md` and the demo page are unchanged.
