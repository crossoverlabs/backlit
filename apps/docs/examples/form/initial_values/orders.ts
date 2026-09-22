import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity', { label: 'Quantity' }),
  fields.date('placedAt', { label: 'Order date' }),
])

const updateOrder = orders
  .action(
    'update',
    z.object({
      quantity: z.number(),
      placedAt: z.string(),
    })
  )
  .use(() => {})

orders.view('edit').use(() => {
  const formBuilder = blocks.form(updateOrder)

  return (
    formBuilder
      .setContent([
        formBuilder.fields(
          ...orders.pick('quantity', 'placedAt')
        ),
      ])
      // [!code highlight:4]
      .withInitialData({
        quantity: '2',
        placedAt: new Date('2026-08-13T00:00:00.000Z'),
      })
  )
})

export default orders
