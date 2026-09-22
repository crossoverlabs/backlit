import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight]
  blocks.callout('Payment is complete.').setTone('success')
)

export default orders
