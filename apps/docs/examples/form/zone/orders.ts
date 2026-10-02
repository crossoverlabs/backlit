import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
])

const updateOrder = orders
  .action('update', z.object({ customerName: z.string() }))
  .use(() => {})

// [!code highlight:6]
const orderForm = orders.zone('order-form').use(() => {
  const formBuilder = blocks.form(updateOrder)
  return formBuilder.setContent([
    formBuilder.fields(...orders.pick('customerName')),
  ])
})

orders
  .view('edit')
  .use(() => blocks.embed(orderForm))

export default orders
