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
      output: {
        /*
         * Only the stylesheet takes the fixed name. The design system's
         * stylesheet carries font faces, so the build emits the font files as
         * assets too. Naming every asset `style.css` made each font collide
         * with the stylesheet, and the one a host imports came out a font.
         */
        assetFileNames: (asset) => {
          const name = asset.names[0] ?? ''
          return name.endsWith('.css') ? 'style.css' : 'files/[name][extname]'
        },
      },
    },
  },
})
