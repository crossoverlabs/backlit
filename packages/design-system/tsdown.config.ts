/*
 * @usebacklit/design-system
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * React is external. The host application owns the React instance. A second
 * copy in this bundle breaks hooks.
 *
 * The stylesheet is not built here. `./styles.css` ships as Tailwind source,
 * and the host's Tailwind compiles it.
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
