import {
  datalist,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'

const customers = defineResource('customers', [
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
  // [!code highlight:9]
  panel([
    datalist({
      name: 'A. Customer',
      email: 'customer@example.com',
      phone: '+1 202 555 0147',
    }).setFields(customers.pick('name', 'email', 'phone')),
  ]).setTitle('Customer details', { icon: 'customers' })
)

export default customers
