import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  // [!code highlight]
  fields.number('stock').useLabel('Stock'),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('stock'))
    .withData({ stock: 128 })
)

export default products
