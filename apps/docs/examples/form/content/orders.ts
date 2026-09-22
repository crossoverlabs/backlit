import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('customerName', { label: 'Customer' }),
  fields.text('notes', { label: 'Notes' }),
])

const createOrder = orders
  .action(
    'create',
    z.object({
      customerName: z.string(),
      notes: z.string(),
    })
  )
  .use(() => {})

orders.view('create').use(() => {
  const formBuilder = blocks.form(createOrder)

  // [!code highlight:8]
  return formBuilder.setContent([
    blocks
      .panel([
        formBuilder.fields(...orders.pick('customerName')),
      ])
      .setTitle('Customer'),
    blocks
      .section('Additional information')
      .setContent([
        formBuilder.fields(...orders.pick('notes')),
      ]),
  ])
})

export default orders
