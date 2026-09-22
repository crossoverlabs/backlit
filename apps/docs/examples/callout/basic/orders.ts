import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight]
  blocks.callout('This order has already shipped.')
)

export default orders
