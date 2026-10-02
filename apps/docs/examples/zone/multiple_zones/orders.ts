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

const revenueZone = orders
  .zone('revenue')
  .use(() =>
    widget()
      .setTitle('Total revenue')
      .setStat({ value: 48_120, field: revenue })
  )
const countZone = orders
  .zone('order-count')
  .use(() =>
    widget()
      .setTitle('Orders')
      .setStat({ value: 1_204, field: count })
  )

orders.view('overview').use(() =>
  blocks.section('Sales').setContent([
    // [!code highlight:2]
    blocks.embed(revenueZone),
    blocks.embed(countZone),
  ])
)

export default orders
