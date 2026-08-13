import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'create',
  z.object({ customerName: z.string() }),
  (ctx) =>
    // [!code highlight:3]
    ctx
      .redirect('orders', 'detail', [42])
      .notify('Order created.')
)

export default orders
