import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:4]
  blocks
    .section('Order status')
    .setContent([
      blocks
        .callout('Payment is complete.')
        .setTone('success'),
      blocks
        .callout('The order is ready to ship.')
        .setTone('info'),
    ])
)

export default orders
