import {
  callout,
  defineResource,
  panel,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order')
    .setContent([
      panel([
        callout('The order is ready to ship.'),
      ]).setTitle('Activity'),
    ])
    // [!code highlight:3]
    .setAside([
      panel([callout('A. Customer')]).setTitle('Customer'),
    ])
)

export default orders
