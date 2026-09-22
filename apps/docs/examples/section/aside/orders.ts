import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  blocks
    .section('Order')
    .setContent([
      blocks
        .panel([
          blocks.callout('The order is ready to ship.'),
        ])
        .setTitle('Activity'),
    ])
    // [!code highlight:3]
    .setAside([
      blocks
        .panel([blocks.callout('A. Customer')])
        .setTitle('Customer'),
    ])
)

export default orders
