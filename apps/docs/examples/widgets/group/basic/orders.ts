import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight]
  widgets.group([widgets.stat('Total revenue', '$48,120')])
)

export default orders
