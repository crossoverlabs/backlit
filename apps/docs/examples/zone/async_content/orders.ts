import { defineResource, widgets, zone } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:5]
  zone('revenue', async () => {
    const revenue = await Promise.resolve('$48,120')

    return widgets.stat('Total revenue', revenue)
  })
)

export default orders
