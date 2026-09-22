import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:6]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setFootnote(
      'Carrier updates can take up to one hour.',
      { icon: 'activity' }
    )
)

export default orders
