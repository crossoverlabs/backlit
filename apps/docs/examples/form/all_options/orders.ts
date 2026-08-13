import {
  form,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName').setLabel('Customer'),
  fields.number('quantity').setLabel('Quantity'),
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
  const formBuilder = form(updateOrder)

  // [!code highlight:17]
  return formBuilder
    .setContent([
      panel([
        formBuilder
          .fields(
            ...orders.pick('customerName', 'quantity')
          )
          .peers(['customerName', 'quantity']),
      ]).setTitle('Order'),
    ])
    .withInitialData({
      customerName: '  Acme  ',
      quantity: '2',
    })
    .setSubmitAction({ label: 'Save order' })
    .setClearAction({ label: 'Reset form' })
    .setRemapper({
      text: (value) => String(value).trim(),
    })
    .onDefect(() => {})
})

export default orders
