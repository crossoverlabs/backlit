import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const email = fields
  .text('email')
  .useLabel('Email')
  .useFormat('email')
const customers = defineResource('customers', [
  // [!code highlight]
  email.clone().useLabel('Work email'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('email'))
    .withData({ email: 'customer@example.com' })
)

export default customers
