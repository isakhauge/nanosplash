import type { useNs as create } from './global.d.ts' with {
  'resolution-mode': 'import',
}

/** The declarations in `global.d.ts`, for files that use `require()`. */
export const useNs: typeof create
