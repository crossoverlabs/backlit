/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/*
 * Datetimes are rendered in the viewer's zone by design, so the tests need a
 * viewer whose zone is known. Without this, an assertion on a rendered instant
 * would pass or fail depending on where the machine running it happens to be.
 */
process.env.TZ = 'UTC'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
})
