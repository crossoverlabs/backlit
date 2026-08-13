import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity').useLabel('Quantity'),
])

const updateOrder = orders.action(
  'update',
  z.object({ quantity: z.number() }),
  () => {}
)

orders.view('edit', () => {
  const form = createForm.for(updateOrder)

  return (
    form
      .useContent([form.fields(...orders.pick('quantity'))])
      .useInitial({ quantity: '1,204' })
      // [!code highlight:10]
      .useRemapper({
        number(value, _field, report) {
          const parsed = Number(
            String(value).replaceAll(',', '')
          )
          return Number.isNaN(parsed)
            ? report('expected a numeric value')
            : parsed
        },
      })
  )
})

export default orders
