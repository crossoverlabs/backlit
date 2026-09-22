import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  blocks
    .section('Order status')
    // [!code highlight]
    .setDescription('Current payment and shipment state.')
    .setContent([
      blocks.callout('This order is ready to ship.'),
    ])
)

export default orders
