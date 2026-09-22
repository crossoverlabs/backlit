import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  // [!code highlight:6]
  blocks
    .panel([blocks.callout('This order is ready to ship.')])
    .setDescription(
      'Placed by A. Customer on 12 August 2026.',
      { icon: 'activity' }
    )
)

export default orders
