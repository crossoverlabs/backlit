/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * The contract is types-only, so the emitted JavaScript is empty by design and
 * the payload is entirely in the declaration files.
 *
 * The build is ESM-only and platform-neutral: the contract describes a wire
 * format, so nothing in it may depend on a runtime. Any server that can emit
 * JSON is a valid producer, and TypeScript consumers are just the first ones.
 */
export default defineConfig({
  entry: ['types/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
})
