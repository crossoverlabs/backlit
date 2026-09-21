import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  // [!code highlight]
  fields.number('stock', { label: 'Stock' }),
])

products.view('detail', () =>
  datalist({ stock: 128 }).setFields(products.pick('stock'))
)

export default products
