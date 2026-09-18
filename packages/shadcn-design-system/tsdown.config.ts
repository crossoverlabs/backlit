import { defineConfig } from 'tsdown'

/**
 * React is external. The host application owns the React instance. A second
 * copy in this bundle breaks hooks.
 */
export default defineConfig({
  entry: ['src/main.ts', 'src/markdown.ts', 'src/charts.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime'],
  },
})
