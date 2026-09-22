import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:4]
  blocks
    .tabs([
      blocks
        .tab('summary', 'Summary')
        .setContent([blocks.callout('The totals.')]),
      blocks
        .tab('items', 'Items')
        .setContent([blocks.callout('The lines.')]),
    ])
    .setDensity('compact')
)

export default orders
