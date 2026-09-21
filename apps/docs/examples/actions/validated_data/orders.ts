import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'create',
  z.object({
    customerName: z
      .string()
      .transform((name) => name.trim()),
  }),
  // [!code highlight:2]
  (ctx) => ctx.notify(`Created ${ctx.data.customerName}.`)
)

export default orders
