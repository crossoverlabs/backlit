import { defineResource, widgets, zone } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:5]
  zone('sales', () => [
    widgets.stat('Total revenue', '$48,120'),
    widgets.stat('Orders', '1,204'),
    widgets.stat('Refund rate', '1.8%'),
  ])
)

export default orders
