import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight]
  callout('Payment is complete.').useTone('success')
)

export default orders
