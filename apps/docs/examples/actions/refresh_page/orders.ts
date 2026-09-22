import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders
  .action('archive', z.object({ orderId: z.string() }))
  .use((ctx) => ctx.refresh())

export default orders
