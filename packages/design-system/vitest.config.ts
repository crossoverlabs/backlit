import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { configDefaults, defineConfig } from 'vitest/config'

/** Tests that run with the `de-DE` browser locale, such as `compact_number_value.de_de.test.tsx`. */
const germanTests = ['tests/**/*.de_de.test.tsx']

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['react', 'react-dom', 'react/jsx-dev-runtime', '@base-ui/react/*'],
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['./tests/setup.ts'],
    // The test files share the clipboard of one browser. A click on a copy chip
    // in one file must not replace the text that a paste test in another file
    // reads, so the files run one at a time.
    fileParallelism: false,
    browser: {
      enabled: true,
      headless: true,
      // The copy chip writes to the clipboard. Chromium asks for the permission,
      // and a headless browser has no person to grant it.
      provider: playwright({
        contextOptions: { permissions: ['clipboard-read', 'clipboard-write'] },
      }),
      instances: [
        { browser: 'chromium', exclude: [...configDefaults.exclude, ...germanTests] },
        // `Intl` reads the locale of the browser once, so a test cannot change it.
        {
          browser: 'chromium',
          name: 'chromium-de-DE',
          include: germanTests,
          provider: playwright({
            contextOptions: {
              locale: 'de-DE',
              permissions: ['clipboard-read', 'clipboard-write'],
            },
          }),
        },
      ],
    },
  },
})
