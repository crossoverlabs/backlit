import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:4]
  section('Order status').setContent([
    callout('Payment is complete.').setTone('success'),
    callout('The order is ready to ship.').setTone('info'),
  ])
)

export default orders
