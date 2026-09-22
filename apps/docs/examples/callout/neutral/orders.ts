import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:3]
  blocks
    .callout('The carrier updates tracking once each hour.')
    .setTone('neutral')
)

export default orders
