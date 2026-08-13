import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity').useLabel('Quantity'),
  fields.date('placedAt').useLabel('Order date'),
])

const updateOrder = orders.action(
  'update',
  z.object({
    quantity: z.number(),
    placedAt: z.string(),
  }),
  () => {}
)

orders.view('edit', () => {
  const form = createForm.for(updateOrder)

  return (
    form
      .useContent([
        form.fields(...orders.pick('quantity', 'placedAt')),
      ])
      // [!code highlight:4]
      .useInitial({
        quantity: '2',
        placedAt: new Date('2026-08-13T00:00:00.000Z'),
      })
  )
})

export default orders
