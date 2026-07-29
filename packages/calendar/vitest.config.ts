/*
 * @backlit/calendar
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/*
 * A calendar decides which day an event falls on, so the machine running the
 * tests must not get a vote. Pinning the zone here means an assertion about a
 * cell is about the calendar's own zone and never about where the test ran.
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
