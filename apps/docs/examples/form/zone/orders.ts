import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
])

const updateOrder = orders
  .action('update', z.object({ customerName: z.string() }))
  .use(() => {})

orders.view('edit').use(() =>
  // [!code highlight:6]
  blocks.zone('order-form', () => {
    const formBuilder = blocks.form(updateOrder)
    return formBuilder.setContent([
      formBuilder.fields(...orders.pick('customerName')),
    ])
  })
)

export default orders
