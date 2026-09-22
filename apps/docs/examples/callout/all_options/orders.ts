import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:4]
  blocks
    .callout('This order has already shipped.')
    .setTitle('Shipped')
    .setTone('warning')
    .setIcon('truck')
)

export default orders
