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
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
  fields.number('convertedPrice', {
    label: 'Converted price',
    // [!code highlight]
    displayVariant: {
      kind: 'currency',
      currencyKey: 'currencyCode',
    },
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
      products.pick(
        'stock',
        'weight',
        'price',
        'convertedPrice',
        'discount'
      )
    )
    .withData({
      stock: 128,
      weight: 1.25,
      price: 149.5,
      convertedPrice: 139.5,
      currencyCode: 'EUR',
      discount: 0.15,
    })
)

export default products
