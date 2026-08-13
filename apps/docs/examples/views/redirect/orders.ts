import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('list', () => callout('Order list content'))

orders.view(
  'legacy',
  // [!code highlight]
  (ctx) => ctx.redirect('orders', 'list')
)

export default orders
