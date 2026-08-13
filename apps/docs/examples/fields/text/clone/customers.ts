import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const email = fields
  .text('email')
  .setLabel('Email')
  .setFormat('email')
const customers = defineResource('customers', [
  // [!code highlight]
  email.clone().setLabel('Work email'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('email'))
    .withData({ email: 'customer@example.com' })
)

export default customers
