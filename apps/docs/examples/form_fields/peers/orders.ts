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
])

const createOrder = orders.action(
  'create',
  z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
  }),
  () => {}
)

orders.view('create', () => {
  const form = createForm.for(createOrder)

  return form.useContent([
    // [!code highlight:5]
    form
      .fields(
        ...orders.pick('firstName', 'lastName', 'email')
      )
      .peers(['firstName', 'lastName']),
  ])
})

export default orders
