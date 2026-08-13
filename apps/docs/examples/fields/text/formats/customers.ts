import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('email').setLabel('Email').setFormat('email'),
  fields
    .text('website')
    .setLabel('Website')
    // [!code highlight:2]
    .setFormat('url'),
  fields.text('phone').setLabel('Phone').setFormat('phone'),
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
