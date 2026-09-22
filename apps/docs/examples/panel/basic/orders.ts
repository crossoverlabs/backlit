import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight]
  blocks.panel([
    blocks.callout('This order is ready to ship.'),
  ])
)

export default orders
