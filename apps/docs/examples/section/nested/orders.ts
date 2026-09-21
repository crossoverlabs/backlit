import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order').setContent([
    // [!code highlight:3]
    section('Shipment').setContent([
      callout('The order is ready to ship.'),
    ]),
  ])
)

export default orders
