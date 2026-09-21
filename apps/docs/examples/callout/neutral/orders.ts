import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  callout(
    'The carrier updates tracking once each hour.'
  ).setTone('neutral')
)

export default orders
