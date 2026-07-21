/*
 * @backlit/sdk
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
 */
export default defineConfig({
  entry: ['src/main.ts', 'src/types.ts', 'src/symbols.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
})
