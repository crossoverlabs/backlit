import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'pay',
  z.object({ card: z.string() }),
  // [!code highlight:4]
  (ctx) =>
    ctx.fail('Payment was declined.', {
      code: 'E_PAYMENT_DECLINED',
    })
)

export default orders
