import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders
  .action(
    'update',
    // [!code highlight]
    ['id'],
    z.object({ customerName: z.string() })
  )
  .use((ctx) =>
    ctx.notify(`Updated order ${ctx.paramValues.id}.`)
  )

export default orders
