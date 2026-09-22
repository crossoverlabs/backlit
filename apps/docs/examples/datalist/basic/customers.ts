import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    format: 'email',
  }),
])

customers.view('detail').use(() =>
  // [!code highlight:6]
  blocks
    .datalist({
      name: 'A. Customer',
      email: 'customer@example.com',
    })
    .setFields(customers.pick('name', 'email'))
)

export default customers
