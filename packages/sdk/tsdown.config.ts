/*
 * @usebacklit/sdk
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
 * Keep protocol and foundation external so the SDK sees field kinds and roles
 * an app adds to the registries. The app and foundation also need to share
 * the same declarations for `User` and `Context`.
 *
 * Each subpath has its own entry: `./types`, `./symbols`, `./factories` and
 * `./adonisjs`. `./factories` re-exports the test factories of `foundation`,
 * so that an app never names `foundation`.
 * The AdonisJS adapter runs only where AdonisJS runs, on Node.js, and
 * `@adonisjs/core` is external: the app installs it.
 */
export default defineConfig({
  entry: [
    'src/main.ts',
    'src/types/main.ts',
    'src/symbols.ts',
    'src/factories/main.ts',
    'src/adonisjs/main.ts',
  ],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: [
      /^@usebacklit\/protocol(\/|$)/,
      /^@usebacklit\/foundation(\/|$)/,
      /^@adonisjs\/core(\/|$)/,
      /^node:/,
    ],
  },
})
