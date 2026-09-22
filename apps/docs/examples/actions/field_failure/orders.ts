import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders
  .action('create', z.object({ email: z.email() }))
  .use((ctx) =>
    ctx.fail({
      email: 'An account uses this email.',
    })
  )

export default orders
