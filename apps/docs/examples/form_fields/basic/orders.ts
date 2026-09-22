import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
  fields.number('quantity', { label: 'Quantity' }),
  fields.date('placedAt', { label: 'Order date' }),
  fields.boolean('expedited', { label: 'Expedited' }),
])

const createOrder = orders
  .action(
    'create',
    z.object({
      customerName: z.string(),
      quantity: z.number(),
      placedAt: z.string(),
      expedited: z.boolean(),
    })
  )
  .use(() => {})

orders.view('create').use(() => {
  const formBuilder = blocks.form(createOrder)

  return formBuilder.setContent([
    // [!code highlight:8]
    formBuilder.fields(
      ...orders.pick(
        'customerName',
        'quantity',
        'placedAt',
        'expedited'
      )
    ),
  ])
})

export default orders
