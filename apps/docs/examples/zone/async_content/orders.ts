import {
  defineResource,
  fields,
  widget,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})

orders.view('overview', () =>
  // [!code highlight:7]
  zone('revenue', async () => {
    const total = await Promise.resolve(48_120)

    return widget()
      .setTitle('Total revenue')
      .setStat({ value: total, field: revenue })
  })
)

export default orders
