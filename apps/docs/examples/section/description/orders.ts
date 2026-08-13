import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order status')
    // [!code highlight]
    .useDescription('Current payment and shipment state.')
    .useContent([callout('This order is ready to ship.')])
)

export default orders
