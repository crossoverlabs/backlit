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
 * The SDK runs wherever the producer's server runs, so the build is ESM-only and
 * platform-neutral: nothing in the authoring layer may reach for a Node API, or
 * it would stop working in the runtimes that are not Node.
 *
 * The protocol and `foundation` are external. Bundled, their declarations are
 * copied into this package's own, and a copy cannot be merged into, so an app
 * that adds a field kind or a role would widen the real registry while the SDK
 * read a frozen copy, and an app that adds to `User` or `Context` would change
 * a copy that `foundation` does not read.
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
    ],
  },
})
