import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
])

const createOrder = orders.action(
  'create',
  z.object({ customerName: z.string() }),
  () => {}
)

orders.view('create', () => {
  // [!code highlight:4]
  const formBuilder = blocks.form(createOrder)
  return formBuilder.setContent([
    formBuilder.fields(...orders.pick('customerName')),
  ])
})

export default orders
