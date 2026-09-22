import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'list',
  // [!code highlight]
  () => blocks.callout('Order list content')
)

export default orders
