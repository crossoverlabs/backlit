import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('email').useLabel('Email').useFormat('email'),
  fields
    .text('website')
    .useLabel('Website')
    // [!code highlight:2]
    .useFormat('url'),
  fields.text('phone').useLabel('Phone').useFormat('phone'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('email', 'website', 'phone'))
    .withData({
      email: 'customer@example.com',
      website: 'https://example.com',
      phone: '+1 202 555 0147',
    })
)

export default customers
