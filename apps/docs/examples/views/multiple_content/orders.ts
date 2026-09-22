import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'list',
  // [!code highlight:4]
  () => [
    blocks.section('Open orders'),
    blocks.callout('12 orders need attention.'),
  ]
)

export default orders
