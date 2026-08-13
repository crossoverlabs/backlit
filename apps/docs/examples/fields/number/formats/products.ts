import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields
    .number('stock')
    .setLabel('Stock')
    // [!code highlight]
    .setFormat('integer'),
  fields
    .number('weight')
    .setLabel('Weight')
    // [!code highlight]
    .setFormat('decimal'),
  fields
    .number('price')
    .setLabel('Price')
    // [!code highlight]
    .setFormat('currency'),
  fields
    .number('discount')
    .setLabel('Discount')
    // [!code highlight]
    .setFormat('percent'),
])

products.view('detail', () =>
  datalist()
    .setFields(
      products.pick('stock', 'weight', 'price', 'discount')
    )
    .withData({
      stock: 128,
      weight: 1.25,
      price: 149.5,
      discount: 0.15,
    })
)

export default products
