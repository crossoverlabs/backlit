/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * Keep `@usebacklit/protocol` external so `ui-core` uses the same registry
 * declarations as the app, including any types the app adds.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['react', 'react-dom', 'react/jsx-runtime', '@usebacklit/protocol'],
  },
})
