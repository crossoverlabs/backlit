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
  // [!code highlight:7]
  blocks.zone('revenue', async () => {
    const total = await Promise.resolve(48_120)

    return widget()
      .setTitle('Total revenue')
      .setStat({ value: total, field: revenue })
  })
)

export default orders
