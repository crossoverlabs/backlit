import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.number('id', { label: 'ID' }),
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    displayVariant: 'email',
  }),
  fields.text('phone', {
    label: 'Phone',
    displayVariant: 'phone',
  }),
])

customers.view('detail', () =>
  datalist()
    // [!code highlight]
    .setFields(customers.pick('name', 'phone'))
    .withData({
      id: 42,
      name: 'A. Customer',
      email: 'customer@example.com',
      phone: '+1 202 555 0147',
    })
)

export default customers
