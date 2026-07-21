/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

/*
 * Vite compiles Tailwind here for two consumers: Storybook (which auto-loads
 * this file and picks up the plugin) and the package build, which emits the
 * shipped `dist/style.css`. Storybook overrides the build inputs below with its
 * own, so the CSS-only build settings apply solely to `vite build`.
 */
export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    outDir: 'dist',
    // tsdown writes main.js/main.d.ts first; keep those on the CSS pass.
    emptyOutDir: false,
    rollupOptions: {
      input: fileURLToPath(new URL('./src/style.css', import.meta.url)),
      output: { assetFileNames: 'style.css' },
    },
  },
})
