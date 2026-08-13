import { defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'private',
  // [!code highlight]
  (ctx) => ctx.error(403, 'E_FORBIDDEN')
)

export default orders
