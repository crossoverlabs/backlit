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
 * The protocol is external. Bundled, its declarations are copied into this
 * package's own, and a copy cannot be merged into, so an app that adds a field
 * kind or a role would widen the real registry while the SDK read a frozen copy.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
  deps: {
    neverBundle: ['@usebacklit/protocol'],
  },
})
