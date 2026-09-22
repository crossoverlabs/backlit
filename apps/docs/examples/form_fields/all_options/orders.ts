import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('firstName', { label: 'First name' }),
  fields.text('lastName', { label: 'Last name' }),
  fields.text('email', { label: 'Email' }),
  fields.text('phone', { label: 'Phone' }),
  fields.text('note', { label: 'Order note' }),
])

const createOrder = orders
  .action(
    'create',
    z.object({
      firstName: z.string(),
      lastName: z.string(),
      email: z.email(),
      phone: z.string(),
      note: z.string(),
    })
  )
  .use(() => {})

orders.view('create').use(() => {
  const formBuilder = blocks.form(createOrder)

  return formBuilder.setContent([
    // [!code highlight:13]
    formBuilder
      .fields(
        ...orders.pick(
          'firstName',
          'lastName',
          'email',
          'phone',
          'note'
        )
      )
      .peers(['firstName', 'lastName'], ['email', 'phone']),
  ])
})

export default orders
