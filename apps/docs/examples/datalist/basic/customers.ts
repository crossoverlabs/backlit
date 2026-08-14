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
  datalist()
    .setFields(customers.pick('name', 'email'))
    .withData({
      name: 'A. Customer',
      email: 'customer@example.com',
    })
)

export default customers
