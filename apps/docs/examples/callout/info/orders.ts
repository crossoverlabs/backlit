import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:3]
  blocks
    .callout('Tracking can take one hour to appear.')
    .setTone('info')
)

export default orders
