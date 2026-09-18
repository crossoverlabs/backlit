import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { getThemeScript } from '@backlit/ui'
import { defineConfig, type Plugin } from 'vite'

/**
 * Puts the theme script at the start of `<head>`. The script sets the colour
 * mode before the first paint, so the page does not show the wrong mode while
 * React loads.
 */
function themeScript(): Plugin {
  return {
    name: 'backlit-theme-script',
    transformIndexHtml() {
      return [{ tag: 'script', children: getThemeScript(), injectTo: 'head-prepend' }]
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), themeScript()],
  server: {
    host: '127.0.0.1',
    port: 5176,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3012', changeOrigin: true },
    },
  },
})
