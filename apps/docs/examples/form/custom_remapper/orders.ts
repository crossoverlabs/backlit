import { form, defineResource, fields } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.number('quantity').setLabel('Quantity'),
])

const updateOrder = orders.action(
  'update',
  z.object({ quantity: z.number() }),
  () => {}
)

orders.view('edit', () => {
  const formBuilder = form(updateOrder)

  return (
    formBuilder
      .setContent([
        formBuilder.fields(...orders.pick('quantity')),
      ])
      .withInitialData({ quantity: '1,204' })
      // [!code highlight:10]
      .setRemapper({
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
