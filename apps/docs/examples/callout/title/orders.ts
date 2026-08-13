import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  callout('This order has already shipped.').setTitle(
    'Shipment status'
  )
)

export default orders
