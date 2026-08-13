import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').useLabel('Customer'),
  fields.number('quantity').useLabel('Quantity'),
  fields.date('placedAt').useLabel('Order date'),
  fields.boolean('expedited').useLabel('Expedited'),
])

const createOrder = orders.action(
  'create',
  z.object({
    customerName: z.string(),
    quantity: z.number(),
    placedAt: z.string(),
    expedited: z.boolean(),
  }),
  () => {}
)

orders.view('create', () => {
  const form = createForm.for(createOrder)

  return form.useContent([
    // [!code highlight:8]
    form.fields(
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
