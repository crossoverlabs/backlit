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

orders.view('overview').use(() =>
  blocks.section('Sales').setContent([
    // [!code highlight:5]
    blocks.zone('revenue', () =>
      widget()
        .setTitle('Total revenue')
        .setStat({ value: 48_120, field: revenue })
    ),
  ])
)

export default orders
