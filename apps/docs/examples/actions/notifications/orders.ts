import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders
  .action('save', z.object({ note: z.string() }))
  .use((ctx) =>
    // [!code highlight:5]
    ctx.notify('Draft saved.').notify({
      text: 'The note is visible to the team.',
      tone: 'info',
    })
  )

export default orders
