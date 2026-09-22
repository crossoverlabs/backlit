import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:7]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setBadge('Shipped', {
      icon: 'shipping',
      tone: 'success',
    })
)

export default orders
