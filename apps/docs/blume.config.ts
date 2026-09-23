import { defineConfig } from 'blume'

export default defineConfig({
  title: 'Backlit',
  integrations: [
    {
      name: 'docs-tunnel',
      hooks: {
        'astro:config:setup': ({ updateConfig }) => {
          updateConfig({
            vite: {
              server: { allowedHosts: ['backlit.adonisjs.com'] },
            },
          })
        },
      },
    },
  ],
  deployment: {
    site: 'https://usebacklit.com',
  },
  basePath: '/docs',
  description: 'Reference documentation for the Backlit SDK and protocol.',
  content: { root: 'docs' },
  navigation: {
    sidebar: {
      items: [
        '/introduction',
        '/sdui',
        '/concepts',
        '/getting-started',
        '/extensions',
        '/manifesto',
        {
          label: 'Reference',
          icon: 'braces',
          items: [
            '/reference/app',
            '/reference/resources',
            '/reference/requests',
            '/reference/state',
            '/reference/agents',
            {
              label: 'Fields',
              root: '/reference/fields',
              items: [
                { label: 'Introduction', href: '/reference/fields' },
                '/reference/fields/text',
                '/reference/fields/number',
                '/reference/fields/boolean',
                '/reference/fields/date',
                '/reference/fields/enum',
                '/reference/fields/json',
                '/reference/fields/image',
                '/reference/fields/group',
                '/reference/fields/ref',
                '/reference/fields/has',
              ],
            },
            {
              label: 'Filters',
              root: '/reference/filters',
              items: [
                { label: 'Introduction', href: '/reference/filters' },
                '/reference/filters/text',
                '/reference/filters/toggle',
                '/reference/filters/select',
                '/reference/filters/date-range',
                '/reference/filters/number-range',
                '/reference/filters/period',
                '/reference/filters/binding',
              ],
            },
            {
              label: 'Views, zones, actions, and lookups',
              root: '/reference/views',
              items: [
                { label: 'Introduction', href: '/reference/views' },
                '/reference/views/view',
                '/reference/views/zone',
                '/reference/views/action',
                '/reference/views/lookup',
              ],
            },
            {
              label: 'Blocks',
              root: '/reference/blocks',
              items: [
                { label: 'Introduction', href: '/reference/blocks' },
                '/reference/blocks/table',
                '/reference/blocks/list',
                '/reference/blocks/timeline',
                '/reference/blocks/callout',
                '/reference/blocks/panel',
                '/reference/blocks/section',
                '/reference/blocks/tabs',
                '/reference/blocks/datalist',
                '/reference/blocks/group',
                '/reference/blocks/segments',
              ],
            },
            {
              label: 'Forms',
              root: '/reference/forms',
              items: [
                { label: 'Introduction', href: '/reference/forms' },
                '/reference/forms/form',
                '/reference/forms/form-fields',
                '/reference/forms/conditions',
                '/reference/forms/repeater',
              ],
            },
            {
              label: 'Widgets',
              root: '/reference/widgets',
              items: [
                { label: 'Introduction', href: '/reference/widgets' },
                '/reference/widgets/widget',
                '/reference/widgets/group',
                '/reference/widgets/charts',
              ],
            },
            {
              label: 'Targets',
              root: '/reference/targets',
              items: [
                { label: 'Introduction', href: '/reference/targets' },
                '/reference/targets/link',
                '/reference/targets/visit',
                '/reference/targets/action',
                '/reference/targets/lookup',
              ],
            },
            {
              label: 'API declarations',
              root: '/reference/api',
              items: [
                '/reference/api/sdk',
                '/reference/api/types',
                '/reference/api/symbols',
              ],
            },
          ],
        },
        {
          label: 'Advanced',
          items: ['/advanced/extensions', '/advanced/field-roles'],
        },
      ],
    },
  },
  ai: { llmsTxt: true },
  markdown: { code: { icons: true, wrap: false } },
})
