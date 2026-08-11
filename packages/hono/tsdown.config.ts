/*
 * @backlit/hono
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * The adapter runs wherever Hono runs, so the build is ESM-only and
 * platform-neutral. The host supplies the server; nothing here reaches for a
 * Node API.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
})
