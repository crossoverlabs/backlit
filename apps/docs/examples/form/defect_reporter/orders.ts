import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import type { Defect } from '@backlit/sdk/types'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity').useLabel('Quantity'),
])

const updateOrder = orders.action(
  'update',
  z.object({ quantity: z.number() }),
  () => {}
)

const defects: Defect[] = []

orders.view('edit', () => {
  const form = createForm.for(updateOrder)

  return (
    form
      .useContent([form.fields(...orders.pick('quantity'))])
      .useInitial({ quantity: 'many' })
      // [!code highlight:3]
      .onDefect((defect) => {
        defects.push(defect)
      })
  )
})

export default orders
