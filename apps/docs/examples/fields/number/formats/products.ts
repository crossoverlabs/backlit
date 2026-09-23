import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.number('id', {
    label: 'ID',
    // [!code highlight]
    format: 'identifier',
  }),
  fields.number('stock', {
    label: 'Stock',
    // [!code highlight]
    format: 'integer',
  }),
  fields.number('weight', {
    // No format: a plain decimal number.
    label: 'Weight',
  }),
  fields.number('price', {
    label: 'Price',
    // [!code highlight:2]
    format: 'currency',
    currency: 'USD',
  }),
  fields
    .number('convertedPrice', {
      label: 'Converted price',
      // [!code highlight]
      format: 'currency',
    })
    // A code the field does not carry comes from each record.
    // [!code highlight]
    .configure((row: { currencyCode: string }) => ({
      currency: row.currencyCode,
    })),
  fields.number('discount', {
    label: 'Discount',
    // [!code highlight]
    format: 'percent',
  }),
  fields.number('shipped', {
    label: 'Shipped',
    // [!code highlight:2]
    format: 'progress',
    max: 240,
  }),
])

products.view('detail').use(() =>
  blocks
    .datalist({
      id: 1042,
      stock: 128,
      weight: 1.25,
      price: 149.5,
      convertedPrice: 139.5,
      currencyCode: 'EUR',
      discount: 0.15,
      shipped: 96,
    })
    .setFields(
      products.pick(
        'id',
        'stock',
        'weight',
        'price',
        'convertedPrice',
        'discount',
        'shipped'
      )
    )
)

export default products
