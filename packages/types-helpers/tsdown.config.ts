/*
 * @backlit/types-helpers
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['types/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
})
