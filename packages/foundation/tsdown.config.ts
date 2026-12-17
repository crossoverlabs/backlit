/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * The build emits platform-neutral ES modules. Use only APIs available
 * in all supported server runtimes.
 *
 * Keep protocol external so foundation sees the types an app adds to the
 * protocol registries. TypeScript would treat bundled declarations as separate types.
 *
 * The types have their own entry, `src/types.ts`, for the subpath `./types`.
 * The test factories have their own entry, `src/factories/main.ts`, for the
 * subpath `./factories`, because only the tests of a consumer need them.
 *
 * `src/app.ts` imports the version from `package.json`, and the build puts it
 * into the output.
 */
export default defineConfig({
  entry: ['src/main.ts', 'src/types.ts', 'src/factories/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['@usebacklit/protocol'],
  },
})
