import { defineConfig, type LibraryFormats } from 'vite-plus'
import path from 'node:path'
import { compactCss } from './scripts/compact-css.ts'

const name = 'ns'
const format = (process.env?.format ?? '') as LibraryFormats
const entry = (process.env?.entry ?? '') as string

export default defineConfig({
  // The CDN entry takes no options, so its bundle leaves the timing code out
  define: { TIMING: !entry.endsWith('iife.ts') },
  plugins: [
    {
      name: 'compact-css',
      enforce: 'pre',
      transform: (code, id) =>
        id.includes('/ns.css') ? compactCss(code) : undefined,
    },
    {
      // The package is "type": "module", so without this file next to it,
      // Node reads the CommonJS bundle as an ES module
      name: 'mark-commonjs',
      generateBundle(options) {
        if (options.format === 'cjs')
          this.emitFile({
            type: 'asset',
            fileName: 'package.json',
            source: '{ "type": "commonjs" }\n',
          })
      },
    },
  ],
  fmt: {
    semi: false,
    singleQuote: true,
    tabWidth: 2,
    printWidth: 80,
  },
  lint: {
    ignorePatterns: ['docs/index.html'],
  },
  test: {
    environment: 'jsdom',
    // The CDN bundle has no timing code, so its entry is tested without it
    projects: [
      {
        extends: true,
        test: {
          name: 'npm',
          exclude: ['**/node_modules/**', 'tests/iife.spec.ts'],
        },
      },
      {
        extends: true,
        define: { TIMING: false },
        test: { name: 'cdn', include: ['tests/iife.spec.ts'] },
      },
    ],
    css: true,
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['lcov', 'text'],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: ['**/*.d.ts'],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
  build: {
    target: ['chrome125', 'edge125', 'firefox127', 'safari17.5'],
    cssMinify: false,
    rolldownOptions: {
      output: { minify: true, generatedCode: { symbols: false } },
    },
    lib: {
      entry: entry, // Path to your library's entry point
      name: name,
      formats: [format], // ESM, CommonJS, IIFE
      fileName: (format) => `${name}.${format}.js`,
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
