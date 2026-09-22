import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:3]
  blocks
    .callout('This order has already shipped.')
    .setIcon('truck')
)

export default orders
