import { defineConfig, devices } from '@playwright/test'

/** The port of `next start`. The spikes of E-012 use 5180. */
const PORT = 5190

/**
 * The tests run against the production build of the app, which the `test`
 * script makes with `next build` first.
 */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `next start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
})
