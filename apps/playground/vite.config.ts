import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

/*
 * The playground frontend. Vite serves the SPA with HMR and proxies `/api` to
 * the Hono host on :3000, so the browser sees one origin. No Tailwind plugin
 * here: this host compiles Tailwind once over every package that puts classes on
 * the page, rather than importing the stylesheet each of them ships. Two
 * separately compiled sheets share one utility layer and their sort orders
 * collide, so one build is the only safe way to combine them.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})
