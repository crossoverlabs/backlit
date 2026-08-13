import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  section('Order status')
    // [!code highlight]
    .setDescription('Current payment and shipment state.')
    .setContent([callout('This order is ready to ship.')])
)

export default orders
