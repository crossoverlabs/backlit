import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const categories = defineResource('categories', [
  // A hue derived from the value: the same name gets the same mark
  // on every page.
  fields.text('name', {
    label: 'Name',
    // [!code highlight]
    displayVariant: 'indicator',
  }),
  // A tone the developer knows at declaration.
  fields.text('queue', {
    label: 'Queue',
    // [!code highlight:2]
    displayVariant: 'indicator',
    tone: 'warning',
  }),
  // A colour the end user picked, stored on the row.
  fields
    .text('label', {
      label: 'Label',
      // [!code highlight]
      displayVariant: 'indicator',
    })
    // [!code highlight]
    .configure((row: { color: string }) => ({
      color: row.color,
    })),
])

categories.view('detail').use(() =>
  blocks
    .datalist({
      name: 'Design',
      queue: 'billing',
      label: 'Bugs',
      color: '#d73a4a',
    })
    .setFields(categories.pick('name', 'queue', 'label'))
)

export default categories
