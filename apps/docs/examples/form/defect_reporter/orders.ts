import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import type { Defect } from '@backlit/sdk/types'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity', { label: 'Quantity' }),
])

const updateOrder = orders.action(
  'update',
  z.object({ quantity: z.number() }),
  () => {}
)

const defects: Defect[] = []

orders.view('edit', () => {
  const formBuilder = blocks.form(updateOrder)

  return (
    formBuilder
      .setContent([
        formBuilder.fields(...orders.pick('quantity')),
      ])
      .withInitialData({ quantity: 'many' })
      // [!code highlight:3]
      .onDefect((defect) => {
        defects.push(defect)
      })
  )
})

export default orders
