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
 * The core runs wherever the server of the app runs, so the build is ESM-only
 * and platform-neutral: nothing in it may reach for a Node API, or it would
 * stop working in the runtimes that are not Node.
 *
 * The protocol is external. Bundled, its declarations are copied into this
 * package's own, and a copy cannot be merged into.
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
