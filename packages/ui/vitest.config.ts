import { fileURLToPath } from 'node:url'

import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { configDefaults, defineConfig } from 'vitest/config'

import { appPageCommands } from './tests/helpers/app_page_commands.ts'
import { createTestManifestPlugin } from './tests/helpers/test_manifest_plugin.ts'

/** Tests that run with the `de-DE` browser locale, such as `field_input.de_de.test.tsx`. */
const germanTests = ['tests/**/*.de_de.test.tsx']

/** Tests that run with the `fr` browser locale, such as `field_value.fr.test.tsx`. */
const frenchTests = ['tests/**/*.fr.test.tsx']

/** Tests that run with the `sw` browser locale, such as `field_input.sw.test.tsx`. */
const swahiliTests = ['tests/**/*.sw.test.tsx']

export default defineConfig({
  plugins: [react(), tailwindcss(), createTestManifestPlugin()],
  resolve: {
    alias: [
      {
        find: /^@usebacklit\/ui$/,
        replacement: fileURLToPath(new URL('./src/main.ts', import.meta.url)),
      },
    ],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-dev-runtime',
      '@base-ui/react/*',
      'react-hook-form',
      '@tanstack/react-router',
      '@usebacklit/ui-core > @tanstack/react-query',
    ],
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['./tests/setup.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      commands: appPageCommands,
      instances: [
        {
          browser: 'chromium',
          exclude: [...configDefaults.exclude, ...germanTests, ...frenchTests, ...swahiliTests],
        },
        // `Intl` reads the locale of the browser once, so a test cannot change it.
        {
          browser: 'chromium',
          name: 'chromium-de-DE',
          include: germanTests,
          provider: playwright({ contextOptions: { locale: 'de-DE' } }),
        },
        {
          browser: 'chromium',
          name: 'chromium-fr',
          include: frenchTests,
          provider: playwright({ contextOptions: { locale: 'fr' } }),
        },
        {
          browser: 'chromium',
          name: 'chromium-sw',
          include: swahiliTests,
          provider: playwright({ contextOptions: { locale: 'sw' } }),
        },
      ],
    },
  },
})
