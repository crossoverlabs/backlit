import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.number('stock', {
    label: 'Stock',
    // [!code highlight]
    displayVariant: 'integer',
  }),
  fields.number('weight', {
    label: 'Weight',
    // [!code highlight]
    displayVariant: 'decimal',
  }),
  fields.number('price', {
    label: 'Price',
    // [!code highlight]
    displayVariant: 'currency',
  }),
  fields.number('discount', {
    label: 'Discount',
    // [!code highlight]
    displayVariant: 'percent',
  }),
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
