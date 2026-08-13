import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:5]
  widgets
    .stat('Orders', '1,204')
    .setDescription('12% more than last month', {
      icon: 'trending-up',
    })
)

export default orders
