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
      .setTitle('Revenue')
      .setStat({ value: 48_120, field: revenue })
  )

orders
  .view('overview')
  // [!code highlight]
  .use(() => blocks.embed(revenueZone))

export default orders
