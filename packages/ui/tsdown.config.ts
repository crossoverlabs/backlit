/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * React is external: the host application owns the React instance, and a second
 * copy bundled in here would break hooks.
 *
 * The stylesheet is not built by tsdown — Tailwind's own CLI compiles it in the
 * same `build` script. The renderer ships its CSS already compiled, so a host
 * imports one file and never configures a build to consume this package.
 */
export default defineConfig({
  entry: ['src/main.ts', 'src/types.ts', 'src/primitives/main.ts', 'src/blocks/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime', '@backlit/design-system'],
  },
})
