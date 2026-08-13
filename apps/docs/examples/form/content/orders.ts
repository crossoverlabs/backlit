import {
  createForm,
  defineResource,
  fields,
  panel,
  section,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').useLabel('Customer'),
  fields.text('notes').useLabel('Notes'),
])

const createOrder = orders.action(
  'create',
  z.object({
    customerName: z.string(),
    notes: z.string(),
  }),
  () => {}
)

orders.view('create', () => {
  const form = createForm.for(createOrder)

  // [!code highlight:8]
  return form.useContent([
    panel([
      form.fields(...orders.pick('customerName')),
    ]).useTitle('Customer'),
    section('Additional information').useContent([
      form.fields(...orders.pick('notes')),
    ]),
  ])
})

export default orders
