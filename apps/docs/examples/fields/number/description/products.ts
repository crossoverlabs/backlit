import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields
    .number('reorderAt')
    .useLabel('Reorder at')
    // [!code highlight:3]
    .useDescription(
      'Create a purchase order when stock reaches this value.'
    ),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('reorderAt'))
    .withData({ reorderAt: 20 })
)

export default products
