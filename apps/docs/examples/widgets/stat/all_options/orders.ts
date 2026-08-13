import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:10]
  widgets
    .stat('Total revenue', '$48,120')
    .setIcon('circle-dollar-sign')
    .setTone('success')
    .setDescription('12% more than last month', {
      icon: 'trending-up',
    })
    .setPoints([12, 18, 15, 22, 30], {
      label: 'Last 30 days',
    })
)

export default orders
