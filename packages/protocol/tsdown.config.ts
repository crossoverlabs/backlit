/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * The protocol is types-only, so the emitted JavaScript is empty by design and
 * the payload is entirely in the declaration files.
 *
 * The build is ESM-only and platform-neutral: the protocol describes a wire
 * format, so nothing in it may depend on a runtime.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'neutral',
  dts: true,
})
