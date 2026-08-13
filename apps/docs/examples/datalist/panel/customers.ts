import {
  datalist,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name').setLabel('Name'),
  fields.text('email').setLabel('Email').setFormat('email'),
  fields.text('phone').setLabel('Phone').setFormat('phone'),
])

customers.view('detail', () =>
  // [!code highlight:9]
  panel([
    datalist()
      .setFields(customers.pick('name', 'email', 'phone'))
      .withData({
        name: 'A. Customer',
        email: 'customer@example.com',
        phone: '+1 202 555 0147',
      }),
  ]).setTitle('Customer details', { icon: 'customers' })
)

export default customers
