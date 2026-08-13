import {
  createForm,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('firstName').useLabel('First name'),
  fields.text('lastName').useLabel('Last name'),
  fields.text('email').useLabel('Email'),
  fields.text('phone').useLabel('Phone'),
  fields.text('note').useLabel('Order note'),
])

const createOrder = orders.action(
  'create',
  z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    phone: z.string(),
    note: z.string(),
  }),
  () => {}
)

orders.view('create', () => {
  const form = createForm.for(createOrder)

  return form.useContent([
    // [!code highlight:13]
    form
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
