import {
  createForm,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').useLabel('Customer'),
  fields.number('quantity').useLabel('Quantity'),
])

const updateOrder = orders.action(
  'update',
  z.object({
    customerName: z.string(),
    quantity: z.number(),
  }),
  () => {}
)

orders.view('edit', () => {
  const form = createForm.for(updateOrder)

  // [!code highlight:17]
  return form
    .useContent([
      panel([
        form
          .fields(
            ...orders.pick('customerName', 'quantity')
          )
          .peers(['customerName', 'quantity']),
      ]).useTitle('Order'),
    ])
    .useInitial({ customerName: '  Acme  ', quantity: '2' })
    .useSubmit('Save order')
    .useClear('Reset form')
    .useRemapper({
      text: (value) => String(value).trim(),
    })
    .onDefect(() => {})
})

export default orders
