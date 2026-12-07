import { defineConfig } from 'blume'

export default defineConfig({
  title: 'Backlit',
  /**
   * The docs live at `usebacklit.com/docs`. A Cloudflare Worker serves this
   * path, and the website on AdonisJS serves each other path. `base` moves
   * each page, link, asset and the search index under `/docs`.
   */
  deployment: {
    base: '/docs',
    site: 'https://usebacklit.com',
  },
})
