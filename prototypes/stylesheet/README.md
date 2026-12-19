# PROTOTYPE: what is the smallest stylesheet that keeps the theming?

Throwaway code for https://github.com/isakhauge/nanosplash/issues/73. Never merge it.

Set up `$TOOLS` as described in `../state-model/README.md`, then:

```sh
node prototypes/stylesheet/build.mjs "$TOOLS"   # sizes of every variant
node prototypes/stylesheet/theme.mjs            # computed styles against the stand-in, in headless Chrome
```

To run the behaviour checks, copy the bundles you want to a folder and run
`OUT=<folder> node prototypes/state-model/check.mjs`.
