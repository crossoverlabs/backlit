import { defineResource, widgets, zone } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'overview',
  // [!code highlight:4]
  () =>
    zone('revenue', () =>
      widgets.stat('Revenue', '$48,120')
    )
)

export default orders
