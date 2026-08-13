import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:4]
  section('Order status').useContent([
    callout('Payment is complete.').useTone('success'),
    callout('The order is ready to ship.').useTone('info'),
  ])
)

export default orders
