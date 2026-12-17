import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Storybook loads this plugin to compile Backlit’s styles with Tailwind CSS.
export default defineConfig({
  plugins: [tailwindcss()],
})
