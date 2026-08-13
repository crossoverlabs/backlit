import { defineResource, widgets, zone } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight:8]
  widgets.group([
    zone('revenue', () =>
      widgets.stat('Total revenue', '$48,120')
    ),
    zone('order-count', () =>
      widgets.stat('Orders', '1,204')
    ),
  ])
)

export default orders
