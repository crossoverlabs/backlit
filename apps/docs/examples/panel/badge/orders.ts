import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:3]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setBadge('Priority')
)

export default orders
