import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'update',
  // [!code highlight]
  { params: ['id'] },
  z.object({ customerName: z.string() }),
  // [!code highlight:2]
  (ctx) =>
    ctx.notify(`Updated order ${ctx.paramValues.id}.`)
)

export default orders
