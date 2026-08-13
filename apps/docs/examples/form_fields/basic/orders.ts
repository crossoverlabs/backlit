import { form, defineResource, fields } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').setLabel('Customer'),
  fields.number('quantity').setLabel('Quantity'),
  fields.date('placedAt').setLabel('Order date'),
  fields.boolean('expedited').setLabel('Expedited'),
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
  const formBuilder = form(createOrder)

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
