import { form, defineResource, fields } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('firstName').setLabel('First name'),
  fields.text('lastName').setLabel('Last name'),
  fields.text('email').setLabel('Email'),
  fields.text('phone').setLabel('Phone'),
  fields.text('note').setLabel('Order note'),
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
  const formBuilder = form(createOrder)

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
