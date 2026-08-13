import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('item').useLabel('Item'),
  fields
    .number('quantity')
    .useLabel('Qty')
    .useFormat('integer'),
  fields
    .number('unitPrice')
    .useLabel('Unit price')
    .useFormat('currency'),
  fields
    .number('lineTotal')
    .useLabel('Total')
    .useFormat('currency'),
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
    // [!code highlight:6]
    .withFooter([
      {
        label: 'Total',
        values: { quantity: 6, lineTotal: 133 },
      },
    ])
)

export default orders
