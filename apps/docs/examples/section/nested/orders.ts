import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order').useContent([
    // [!code highlight:3]
    section('Shipment').useContent([
      callout('The order is ready to ship.'),
    ]),
  ])
)

export default orders
