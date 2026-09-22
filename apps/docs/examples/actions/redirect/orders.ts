import { defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])
const orderDetail = orders
  .view('detail', ['id'])
  .use(() => [])

orders
  .action('create', z.object({ customerName: z.string() }))
  .use((ctx) =>
    // [!code highlight:3]
    ctx
      .redirectTo(orderDetail, [42])
      .notify('Order created.')
  )

export default orders
