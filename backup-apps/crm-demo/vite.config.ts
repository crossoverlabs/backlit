import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

/*
 * The CRM frontend. Vite serves the SPA with HMR and proxies `/api` to the
 * Hono host on :3011, so the browser sees one origin.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5175,
    proxy: {
      '/api': { target: 'http://localhost:3011', changeOrigin: true },
    },
  },
})
