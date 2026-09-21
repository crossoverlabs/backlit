import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action(
  'create',
  // [!code highlight:5]
  z.object({
    customerName: z
      .string()
      .min(1, 'Customer name is required.'),
  }),
  () => {}
)

export default orders
