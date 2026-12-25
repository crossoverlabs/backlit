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
  navigation: {
    sidebar: [
      '/',
      {
        label: 'Getting Started',
        items: [
          '/getting-started/core-concepts',
          {
            label: 'Installation',
            root: '/getting-started/installation',
            display: 'group',
            items: ['/getting-started/installation/adonisjs'],
          },
          '/getting-started/quick-start',
        ],
      },
      {
        label: 'Server',
        items: [
          '/server/overview',
          '/server/app',
          '/server/resources',
          '/server/state',
          '/server/actions',
          '/server/middleware',
          '/server/adonisjs',
          '/server/debugging',
        ],
      },
      {
        label: 'Client',
        items: [
          '/client/overview',
          '/client/routing',
          '/client/custom-pages',
          '/client/layout',
          '/client/styling',
        ],
      },
      {
        label: 'Blocks',
        items: ['/blocks/overview', '/blocks/callout'],
      },
      {
        label: 'Fields',
        items: [
          '/fields/overview',
          '/fields/boolean',
          '/fields/text',
          '/fields/number',
          '/fields/tones',
        ],
      },
      {
        label: 'Extending',
        items: [
          '/extending/overview',
          '/extending/blocks',
          '/extending/fields',
          '/extending/normalization',
          '/extending/routers',
          '/extending/framework-adapters',
        ],
      },
    ],
  },
})
