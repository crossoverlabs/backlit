import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.number('reorderAt', {
    label: 'Reorder at',
    // [!code highlight:2]
    description:
      'Create a purchase order when stock reaches this value.',
  }),
])

products
  .view('detail')
  .use(() =>
    blocks
      .datalist({ reorderAt: 20 })
      .setFields(products.pick('reorderAt'))
  )

export default products
