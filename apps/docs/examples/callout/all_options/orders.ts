import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:4]
  callout('This order has already shipped.')
    .setTitle('Shipped')
    .setTone('warning')
    .setIcon('truck')
)

export default orders
