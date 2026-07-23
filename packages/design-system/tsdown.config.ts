/*
 * @backlit/design-system
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * React is external: the host application owns the React instance, and a second
 * copy bundled in here would break hooks — the same reason coss must resolve to a
 * single instance ([[0042]], [[0047]]).
 *
 * The theme is not built here. It ships as `theme.css` source; `@backlit/ui` owns
 * the Tailwind compile and pulls this theme into the one stylesheet a host imports.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime'],
  },
})
