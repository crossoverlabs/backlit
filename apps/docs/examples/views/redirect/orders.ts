import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

const orderList = orders.view('list', () =>
  blocks.callout('Order list content')
)

orders.view(
  'legacy',
  // [!code highlight]
  (ctx) => ctx.redirectTo(orderList)
)

export default orders
