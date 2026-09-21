import { callout, defineResource } from '@backlit/sdk'

// [!code highlight]
const orders = defineResource('orders', [])

orders.view('overview', () =>
  callout('The orders resource is available.')
)

export default orders
