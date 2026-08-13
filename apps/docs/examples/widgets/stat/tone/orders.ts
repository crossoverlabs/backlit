import { defineResource, widgets } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight]
  widgets.stat('Net revenue', '$45,700').useTone('success')
)

export default orders
