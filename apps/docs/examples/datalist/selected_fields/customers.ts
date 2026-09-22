import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.number('id', { label: 'ID' }),
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    format: 'email',
  }),
  fields.text('phone', {
    label: 'Phone',
    format: 'phone',
  }),
])

customers.view('detail').use(() =>
  blocks
    .datalist({
      id: 42,
      name: 'A. Customer',
      email: 'customer@example.com',
      phone: '+1 202 555 0147',
    })
    // [!code highlight]
    .setFields(customers.pick('name', 'phone'))
)

export default customers
