import {
  createForm,
  defineResource,
  fields,
  zone,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').useLabel('Customer'),
])

const updateOrder = orders.action(
  'update',
  z.object({ customerName: z.string() }),
  () => {}
)

orders.view('edit', () =>
  // [!code highlight:6]
  zone('order-form', () => {
    const form = createForm.for(updateOrder)
    return form.useContent([
      form.fields(...orders.pick('customerName')),
    ])
  })
)

export default orders
