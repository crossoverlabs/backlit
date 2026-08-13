import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:10]
  widgets
    .stat('Total revenue', '$48,120')
    .useIcon('circle-dollar-sign')
    .useTone('success')
    .useDescription('12% more than last month', {
      icon: 'trending-up',
    })
    .usePoints([12, 18, 15, 22, 30], {
      label: 'Last 30 days',
    })
)

export default orders
