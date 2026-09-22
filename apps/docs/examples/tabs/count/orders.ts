import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:9]
  blocks.tabs([
    blocks
      .tab('summary', 'Summary')
      .setIcon('receipt')
      .setContent([blocks.callout('The totals.')]),
    blocks
      .tab('items', 'Items')
      .setCount(4)
      .setContent([blocks.callout('The lines.')]),
    blocks
      .tab('returns', 'Returns')
      .setCount(1, { tone: 'danger', variant: 'badge' })
      .setContent([
        blocks
          .callout('One line came back.')
          .setTone('danger'),
      ]),
  ])
)

export default orders
