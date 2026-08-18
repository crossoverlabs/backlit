import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('email', {
    label: 'Email',
    displayVariant: 'email',
  }),
  fields.text('website', {
    label: 'Website',
    displayVariant: 'url',
  }),
  fields.text('phone', {
    label: 'Phone',
    displayVariant: 'phone',
  }),
])

customers.view('detail', () =>
  datalist({
    email: 'customer@example.com',
    website: 'https://example.com',
    phone: '+1 202 555 0147',
  }).setFields(customers.pick('email', 'website', 'phone'))
)

export default customers
