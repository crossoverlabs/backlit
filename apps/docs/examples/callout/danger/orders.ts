import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight]
  callout('Payment failed.').useTone('danger')
)

export default orders
