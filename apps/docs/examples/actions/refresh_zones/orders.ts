import { blocks, defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

const orderTotals = orders
  .zone('totals', ['id'])
  .use((ctx) =>
    blocks.callout(`Totals for order ${ctx.paramValues.id}`)
  )

orders
  .action('recalculate', z.object({ orderId: z.string() }))
  .use((ctx) =>
    // [!code highlight:3]
    ctx
      .refreshZone(orderTotals, [ctx.data.orderId])
      .notify('Order totals recalculated.')
  )

export default orders
