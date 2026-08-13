import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])
const orderDetail = orders.view(
  'detail',
  { params: ['id'] },
  () => []
)

orders.action(
  'create',
  z.object({ customerName: z.string() }),
  (ctx) =>
    // [!code highlight:3]
    ctx
      .redirectTo(orderDetail, [42])
      .notify('Order created.')
)

export default orders
