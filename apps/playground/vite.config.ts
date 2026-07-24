import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/*
 * The playground frontend. Vite serves the SPA with HMR and proxies `/api` to
 * the Hono host on :3000, so the browser sees one origin. No Tailwind plugin
 * here: `@backlit/ui` owns the one compiled stylesheet the client imports
 * ([[0047]]), so this host configures no CSS build.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
