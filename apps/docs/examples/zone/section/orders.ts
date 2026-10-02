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

const revenueZone = orders
  .zone('revenue')
  .use(() =>
    widget()
      .setTitle('Total revenue')
      .setStat({ value: 48_120, field: revenue })
  )

orders.view('overview').use(() =>
  blocks
    .section('Sales')
    // [!code highlight]
    .setContent([blocks.embed(revenueZone)])
)

export default orders
