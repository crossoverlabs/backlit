import { defineConfig } from 'blume'

export default defineConfig({
  title: 'Backlit',
  description: 'Reference documentation for the Backlit SDK and protocol.',
  content: {
    root: 'docs',
  },
  ai: {
    llmsTxt: true,
  },
  markdown: {
    code: {
      icons: true,
      wrap: false,
    },
  },
})
