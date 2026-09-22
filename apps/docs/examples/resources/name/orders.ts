import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview').use(() =>
  // [!code highlight]
  blocks.callout(`Resource: ${orders.name}`)
)

export default orders
