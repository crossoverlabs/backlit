import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const price = fields
  .number('price')
  .setLabel('Price')
  .setFormat('decimal')
const products = defineResource('products', [
  // [!code highlight]
  price.clone().setFormat('currency'),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('price'))
    .withData({ price: 149.5 })
)

export default products
