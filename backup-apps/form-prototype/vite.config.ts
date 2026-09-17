import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/*
 * THROWAWAY PROTOTYPE. No Tailwind — plain CSS, since nothing here is testing
 * how a form looks.
 */
export default defineConfig({
  server: {
    port: 5174,
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  plugins: [react()],
})
