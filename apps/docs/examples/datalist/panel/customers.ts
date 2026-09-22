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
  fields.text('phone', {
    label: 'Phone',
    format: 'phone',
  }),
])

customers.view('detail').use(() =>
  // [!code highlight:9]
  blocks
    .panel([
      blocks
        .datalist({
          name: 'A. Customer',
          email: 'customer@example.com',
          phone: '+1 202 555 0147',
        })
        .setFields(
          customers.pick('name', 'email', 'phone')
        ),
    ])
    .setTitle('Customer details', { icon: 'customers' })
)

export default customers
