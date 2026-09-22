import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:6]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setTitle('Order 1042', {
      icon: 'orders',
    })
)

export default orders
