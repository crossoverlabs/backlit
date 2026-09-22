import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight]
  blocks.callout('Payment failed.').setTone('danger')
)

export default orders
