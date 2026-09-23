/*
 * @backlit/adonisjs
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineConfig } from 'tsdown'

/**
 * AdonisJS runs on Node, and the adapter reads an uploaded file from the
 * temporary path the body parser wrote it to. The build is ESM-only, the
 * format the framework loads.
 */
export default defineConfig({
  entry: ['src/main.ts'],
  format: 'esm',
  platform: 'node',
  dts: true,
  // The Node platform writes `.mjs` by default. The package declares a module
  // type, so the plain extensions are already ESM and they are what every
  // other package in the workspace publishes.
  outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
})
