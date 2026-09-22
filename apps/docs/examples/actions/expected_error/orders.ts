import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders
  .action('cancel', z.object({ orderId: z.string() }))
  .use((ctx) =>
    // [!code highlight:7]
    ctx
      .error(403, 'E_ORDER_LOCKED')
      .setErrors([
        {
          message: 'This order can no longer be cancelled.',
        },
      ])
      .notify({
        text: 'No changes were made.',
        tone: 'warning',
      })
  )

export default orders
