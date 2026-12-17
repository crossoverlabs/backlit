import path from 'node:path'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig, mergeConfig } from 'vitest/config'

import viteConfig from './vite.config.ts'

const configDir = path.join(import.meta.dirname, '.storybook')

/** A Vitest project that runs each story, with its axe check, in one theme. */
function themeProject(theme: 'light' | 'dark') {
  return {
    extends: true,
    plugins: [storybookTest({ configDir, initialGlobals: { theme } })],
    test: {
      name: `storybook-${theme}`,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' as const }],
      },
    },
  }
}

// Vitest does not read `vite.config.ts` when this file exists, so it merges it for Tailwind.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [themeProject('light'), themeProject('dark')],
    },
  })
)
