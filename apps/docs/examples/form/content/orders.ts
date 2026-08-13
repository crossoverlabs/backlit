import {
  form,
  defineResource,
  fields,
  panel,
  section,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').setLabel('Customer'),
  fields.text('notes').setLabel('Notes'),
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
  const formBuilder = form(createOrder)

  // [!code highlight:8]
  return formBuilder.setContent([
    panel([
      formBuilder.fields(...orders.pick('customerName')),
    ]).setTitle('Customer'),
    section('Additional information').setContent([
      formBuilder.fields(...orders.pick('notes')),
    ]),
  ])
})

export default orders
