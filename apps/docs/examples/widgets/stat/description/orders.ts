import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:3]
  widgets
    .stat('Orders', '1,204')
    .useDescription('12% more than last month')
)

export default orders
