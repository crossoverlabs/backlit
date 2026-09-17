/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * Three entries, because an extension is installed twice and the halves cannot
 * be built together: the builder must never be pulled into a browser bundle, and
 * the components must never be pulled into the server's.
 *
 * `types` is the third because it is the only part both halves share. It carries
 * the node's shape and the declaration that adds it to the protocol's registry
 * of blocks, which has to be in front of the compiler on both sides.
 *
 * React and every Backlit package stay external. The host owns the React
 * instance, and a second copy of the SDK here would mean a second set of
 * builders, so neither is bundled.
 */
export default defineConfig({
  entry: {
    main: 'src/server/main.ts',
    client: 'src/client/main.ts',
    types: 'src/types.ts',
  },
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: [
      'react',
      'react/jsx-runtime',
      '@backlit/sdk',
      '@backlit/ui',
      '@backlit/contract',
      '@backlit/shadcn-design-system',
    ],
  },
})
