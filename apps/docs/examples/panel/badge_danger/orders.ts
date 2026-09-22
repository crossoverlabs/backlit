import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:6]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setBadge('Payment failed', {
      tone: 'danger',
    })
)

export default orders
