import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Storybook reads this file. The Tailwind of the app compiles the styles of Backlit.
export default defineConfig({
  plugins: [tailwindcss()],
})
