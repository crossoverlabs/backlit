import {
  blocks,
  defineResource,
  fields,
  remappers,
} from '@backlit/sdk'
import { z } from 'zod'

// [!code highlight:10]
remappers.registerRemappers('input', {
  number(value, _field, _record, _parent, report) {
    const parsed = Number(String(value).replaceAll(',', ''))
    return Number.isNaN(parsed)
      ? report('expected a numeric value')
      : parsed
  },
})

const orders = defineResource('orders', [
  fields.number('quantity', { label: 'Quantity' }),
])

const updateOrder = orders
  .action('update', z.object({ quantity: z.number() }))
  .use(() => {})

orders.view('edit').use(() => {
  const formBuilder = blocks.form(updateOrder)

  return formBuilder
    .setContent([
      formBuilder.fields(...orders.pick('quantity')),
    ])
    .withInitialData({ quantity: '1,204' })
})

export default orders
