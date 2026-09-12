import { defineConfig } from 'blume'

export default defineConfig({
  title: 'Backlit',
  description: 'Reference documentation for the Backlit SDK and protocol.',
  content: {
    root: 'docs',
  },
  navigation: {
    sidebar: {
      items: [
        {
          label: 'Advanced',
          items: ['/advanced/field-roles'],
        },
        {
          label: 'Reference',
          icon: 'braces',
          items: [
            '/reference/resources',
            {
              label: 'Fields',
              root: '/reference/fields',
              items: [
                '/reference/fields/text',
                '/reference/fields/number',
                '/reference/fields/boolean',
                '/reference/fields/date',
                '/reference/fields/enum',
                '/reference/fields/group',
                '/reference/fields/ref',
                '/reference/fields/has',
              ],
            },
            {
              label: 'Filters',
              root: '/reference/filters',
              items: [
                '/reference/filters/text',
                '/reference/filters/toggle',
                '/reference/filters/select',
                '/reference/filters/date-range',
                '/reference/filters/period',
                '/reference/filters/binding',
              ],
            },
            {
              label: 'Views, zones, and actions',
              root: '/reference/views',
              items: [
                '/reference/views/view',
                '/reference/views/zone',
                '/reference/views/action',
              ],
            },
            {
              label: 'Blocks',
              root: '/reference/blocks',
              items: [
                '/reference/blocks/table',
                '/reference/blocks/callout',
                '/reference/blocks/panel',
                '/reference/blocks/section',
                '/reference/blocks/tabs',
                '/reference/blocks/datalist',
              ],
            },
            {
              label: 'Form and form fields',
              root: '/reference/forms',
              items: ['/reference/forms/form', '/reference/forms/form-fields'],
            },
            {
              label: 'Widgets',
              root: '/reference/widgets',
              items: ['/reference/widgets/widget', '/reference/widgets/group'],
            },
            {
              label: 'Targets',
              root: '/reference/targets',
              items: ['/reference/targets/link', '/reference/targets/lookup'],
            },
          ],
        },
      ],
    },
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
