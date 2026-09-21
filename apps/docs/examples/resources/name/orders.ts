import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  // [!code highlight]
  callout(`Resource: ${orders.name}`)
)

export default orders
