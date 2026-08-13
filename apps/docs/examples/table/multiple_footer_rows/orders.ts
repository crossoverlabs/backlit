import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('item').setLabel('Item'),
  fields
    .number('quantity')
    .setLabel('Qty')
    .setFormat('integer'),
  fields
    .number('unitPrice')
    .setLabel('Unit price')
    .setFormat('currency'),
  fields
    .number('lineTotal')
    .setLabel('Total')
    .setFormat('currency'),
])

orders.view('detail', () =>
  table()
    .setFields(
      orders.pick(
        'item',
        'quantity',
        'unitPrice',
        'lineTotal'
      )
    )
    .withData([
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
