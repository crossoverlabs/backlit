import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:3]
  blocks
    .section('Order status')
    .setContent([
      blocks.callout('This order is ready to ship.'),
    ])
)

export default orders
