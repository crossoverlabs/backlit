import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:5]
  widgets
    .stat('Total revenue', '$48,120')
    .setPoints([12, 18, 15, 22, 30], {
      label: 'Last 30 days',
    })
)

export default orders
