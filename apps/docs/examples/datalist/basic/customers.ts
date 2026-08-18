import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    displayVariant: 'email',
  }),
])

customers.view('detail', () =>
  // [!code highlight:6]
  datalist({
    name: 'A. Customer',
    email: 'customer@example.com',
  }).setFields(customers.pick('name', 'email'))
)

export default customers
