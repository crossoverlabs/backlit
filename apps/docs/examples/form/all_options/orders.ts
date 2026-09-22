import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
  fields.number('quantity', { label: 'Quantity' }),
])

const updateOrder = orders
  .action(
    'update',
    z.object({
      customerName: z.string(),
      quantity: z.number(),
    })
  )
  .use(() => {})

orders.view('edit').use(() => {
  const formBuilder = blocks.form(updateOrder)

  // [!code highlight:14]
  return formBuilder
    .setContent([
      blocks
        .panel([
          formBuilder
            .fields(
              ...orders.pick('customerName', 'quantity')
            )
            .peers(['customerName', 'quantity']),
        ])
        .setTitle('Order'),
    ])
    .withInitialData({
      customerName: '  Acme  ',
      quantity: '2',
    })
    .setSubmitAction({ label: 'Save order' })
    .setClearAction({ label: 'Reset form' })
    .onDefect(() => {})
})

export default orders
