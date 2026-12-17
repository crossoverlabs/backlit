/*
 * @usebacklit/ui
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
 * Keep protocol external so the renderer sees new field kinds that an app
 * adds to the registry. With a bundled copy, TypeScript would reject
 * components registered for those kinds.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      '@usebacklit/protocol',
      '@usebacklit/design-system',
      '@usebacklit/ui-core',
    ],
  },
})
