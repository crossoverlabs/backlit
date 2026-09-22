import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  blocks.section('Order').setContent([
    // [!code highlight:3]
    blocks
      .section('Shipment')
      .setContent([
        blocks.callout('The order is ready to ship.'),
      ]),
  ])
)

export default orders
