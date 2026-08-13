import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight]
  widgets.stat('Open orders', '128').useIcon('package-open')
)

export default orders
