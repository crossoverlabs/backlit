import {
  callout,
  defineResource,
  panel,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order')
    .useContent([
      panel([
        callout('The order is ready to ship.'),
      ]).useTitle('Activity'),
    ])
    // [!code highlight:3]
    .useAside([
      panel([callout('A. Customer')]).useTitle('Customer'),
    ])
)

export default orders
