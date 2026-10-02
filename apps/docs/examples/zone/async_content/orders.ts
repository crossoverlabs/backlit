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

// [!code highlight:7]
const revenueZone = orders.zone('revenue').use(async () => {
  const total = await Promise.resolve(48_120)

  return widget()
    .setTitle('Total revenue')
    .setStat({ value: total, field: revenue })
})

orders
  .view('overview')
  .use(() => blocks.embed(revenueZone))

export default orders
