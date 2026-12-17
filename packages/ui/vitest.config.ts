import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { configDefaults, defineConfig } from 'vitest/config'

/** Tests that run with the `de-DE` browser locale, such as `field_input.de_de.test.tsx`. */
const germanTests = ['tests/**/*.de_de.test.tsx']

/** Tests that run with the `fr` browser locale, such as `field_value.fr.test.tsx`. */
const frenchTests = ['tests/**/*.fr.test.tsx']

/** Tests that run with the `sw` browser locale, such as `field_input.sw.test.tsx`. */
const swahiliTests = ['tests/**/*.sw.test.tsx']

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['react', 'react-dom', 'react/jsx-dev-runtime', '@base-ui/react/*', 'react-hook-form'],
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['./tests/setup.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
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
