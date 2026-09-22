import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

// [!code highlight:5]
orders
  .action('create', z.object({ customerName: z.string() }))
  .use(() => {})

export default orders
