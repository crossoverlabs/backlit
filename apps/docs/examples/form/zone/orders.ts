import {
  form,
  defineResource,
  fields,
  zone,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
])

const updateOrder = orders.action(
  'update',
  z.object({ customerName: z.string() }),
  () => {}
)

orders.view('edit', () =>
  // [!code highlight:6]
  zone('order-form', () => {
    const formBuilder = form(updateOrder)
    return formBuilder.setContent([
      formBuilder.fields(...orders.pick('customerName')),
    ])
  })
)

export default orders
