import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

/*
 * The demo store frontend. Vite serves the SPA with HMR and proxies `/api` to
 * the Hono host on :3010, so the browser sees one origin.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://localhost:3010', changeOrigin: true },
    },
  },
})
