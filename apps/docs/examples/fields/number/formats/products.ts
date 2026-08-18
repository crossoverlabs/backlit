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
    // [!code highlight:2]
    // A currency variant without a code reads it off each value.
    displayVariant: { kind: 'currency' },
  }),
  fields.number('discount', {
    label: 'Discount',
    // [!code highlight]
    displayVariant: 'percent',
  }),
])

products.view('detail', () =>
  datalist({
    stock: 128,
    weight: 1.25,
    price: 149.5,
    convertedPrice: { value: 139.5, currency: 'EUR' },
    discount: 0.15,
  }).setFields(
    products.pick(
      'stock',
      'weight',
      'price',
      'convertedPrice',
      'discount'
    )
  )
)

export default products
