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
    tabs: [
      { label: 'Guides', path: '/guides', href: '/guides/introduction' },
      { label: 'SDK', path: '/sdk', href: '/sdk/app' },
      { label: 'Protocol', path: '/protocol', href: '/protocol/responses' },
    ],
    sidebar: {
      items: [
        {
          label: 'Guides',
          root: '/guides',
          items: [
            '/guides/introduction',
            '/guides/sdui',
            '/guides/concepts',
            '/guides/getting-started',
            '/guides/extensions',
            '/guides/manifesto',
            {
              label: 'Advanced',
              items: [
                '/guides/advanced/extensions',
                '/guides/advanced/field-roles',
              ],
            },
          ],
        },
        {
          label: 'Protocol',
          root: '/protocol',
          items: ['/protocol/responses'],
        },
        {
          label: 'SDK',
          root: '/sdk',
          icon: 'braces',
          items: [
            '/sdk/app',
            '/sdk/resources',
            '/sdk/requests',
            '/sdk/state',
            '/sdk/agents',
            {
              label: 'Fields',
              root: '/sdk/fields',
              items: [
                { label: 'Introduction', href: '/sdk/fields' },
                '/sdk/fields/text',
                '/sdk/fields/number',
                '/sdk/fields/boolean',
                '/sdk/fields/date',
                '/sdk/fields/enum',
                '/sdk/fields/json',
                '/sdk/fields/image',
                '/sdk/fields/group',
                '/sdk/fields/ref',
                '/sdk/fields/has',
              ],
            },
            {
              label: 'Filters',
              root: '/sdk/filters',
              items: [
                { label: 'Introduction', href: '/sdk/filters' },
                '/sdk/filters/text',
                '/sdk/filters/toggle',
                '/sdk/filters/select',
                '/sdk/filters/date-range',
                '/sdk/filters/number-range',
                '/sdk/filters/period',
                '/sdk/filters/binding',
              ],
            },
            {
              label: 'Views, zones, actions, and lookups',
              root: '/sdk/views',
              items: [
                { label: 'Introduction', href: '/sdk/views' },
                '/sdk/views/view',
                '/sdk/views/zone',
                '/sdk/views/action',
                '/sdk/views/lookup',
              ],
            },
            {
              label: 'Blocks',
              root: '/sdk/blocks',
              items: [
                { label: 'Introduction', href: '/sdk/blocks' },
                '/sdk/blocks/table',
                '/sdk/blocks/list',
                '/sdk/blocks/timeline',
                '/sdk/blocks/callout',
                '/sdk/blocks/panel',
                '/sdk/blocks/section',
                '/sdk/blocks/tabs',
                '/sdk/blocks/datalist',
                '/sdk/blocks/group',
                '/sdk/blocks/segments',
              ],
            },
            {
              label: 'Forms',
              root: '/sdk/forms',
              items: [
                { label: 'Introduction', href: '/sdk/forms' },
                '/sdk/forms/form',
                '/sdk/forms/form-fields',
                '/sdk/forms/conditions',
                '/sdk/forms/repeater',
              ],
            },
            {
              label: 'Widgets',
              root: '/sdk/widgets',
              items: [
                { label: 'Introduction', href: '/sdk/widgets' },
                '/sdk/widgets/widget',
                '/sdk/widgets/group',
                '/sdk/widgets/charts',
              ],
            },
            {
              label: 'Targets',
              root: '/sdk/targets',
              items: [
                { label: 'Introduction', href: '/sdk/targets' },
                '/sdk/targets/link',
                '/sdk/targets/visit',
                '/sdk/targets/action',
                '/sdk/targets/lookup',
              ],
            },
            {
              label: 'API declarations',
              root: '/sdk/api',
              items: ['/sdk/api/sdk', '/sdk/api/types', '/sdk/api/symbols'],
            },
          ],
        },
      ],
    },
  },
  ai: { llmsTxt: true },
  markdown: { code: { icons: true, wrap: false } },
})
