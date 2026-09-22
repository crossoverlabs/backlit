import {
  blocks,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})
const count = fields.number('count', { format: 'integer' })

orders.view('overview').use(() =>
  blocks.section('Sales').setContent([
    // [!code highlight:10]
    blocks.zone('revenue', () =>
      widget()
        .setTitle('Total revenue')
        .setStat({ value: 48_120, field: revenue })
    ),
    blocks.zone('order-count', () =>
      widget()
        .setTitle('Orders')
        .setStat({ value: 1_204, field: count })
    ),
  ])
)

export default orders
