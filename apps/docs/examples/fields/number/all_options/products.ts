import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  // [!code highlight:6]
  fields
    .number('price')
    .useLabel('Price')
    .useDescription('The current price before tax.')
    .useFormat('currency')
    .useStep(0.01),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('price'))
    .withData({ price: 149.5 })
)

export default products
