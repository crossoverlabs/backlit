import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields
    .number('stock')
    .useLabel('Stock')
    // [!code highlight]
    .useFormat('integer'),
  fields
    .number('weight')
    .useLabel('Weight')
    // [!code highlight]
    .useFormat('decimal'),
  fields
    .number('price')
    .useLabel('Price')
    // [!code highlight]
    .useFormat('currency'),
  fields
    .number('discount')
    .useLabel('Discount')
    // [!code highlight]
    .useFormat('percent'),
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
