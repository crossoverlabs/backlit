import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  section('Order status').useContent([
    callout('This order is ready to ship.'),
  ])
)

export default orders
