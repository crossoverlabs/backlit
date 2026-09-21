import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'list',
  // [!code highlight]
  () => callout('Order list content')
)

export default orders
