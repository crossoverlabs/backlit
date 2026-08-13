import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').useLabel('Customer'),
])

const createOrder = orders.action(
  'create',
  z.object({ customerName: z.string() }),
  () => {}
)

orders.view('create', () => {
  // [!code highlight:4]
  const form = createForm.for(createOrder)
  return form.useContent([
    form.fields(...orders.pick('customerName')),
  ])
})

export default orders
