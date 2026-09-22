import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('item', { label: 'Item' }),
  fields.number('quantity', {
    label: 'Qty',
    format: 'integer',
  }),
  fields.number('unitPrice', {
    label: 'Unit price',
    format: 'currency',
    currency: 'USD',
  }),
  fields.number('lineTotal', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view('detail').use(() =>
  blocks
    .table([
      {
        item: 'Desk lamp',
        quantity: 2,
        unitPrice: 49.5,
        lineTotal: 99,
      },
      {
        item: 'LED bulb',
        quantity: 4,
        unitPrice: 8.5,
        lineTotal: 34,
      },
    ])
    .setFields(
      orders.pick(
        'item',
        'quantity',
        'unitPrice',
        'lineTotal'
      )
    )
    // [!code highlight:8]
    .withFooter([
      { label: 'Subtotal', values: { lineTotal: 133 } },
      { label: 'Tax', values: { lineTotal: 26.6 } },
      {
        label: 'Total',
        values: { quantity: 6, lineTotal: 159.6 },
      },
    ])
)

export default orders
