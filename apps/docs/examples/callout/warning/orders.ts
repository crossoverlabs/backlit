import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  callout(
    'This order will ship without insurance.'
  ).setTone('warning')
)

export default orders
