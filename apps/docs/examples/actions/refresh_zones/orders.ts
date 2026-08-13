import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'recalculate',
  z.object({ orderId: z.string() }),
  (ctx) =>
    // [!code highlight:3]
    ctx
      .refresh('basket', 'totals')
      .notify('Order totals recalculated.')
)

export default orders
