import {
  datalist,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
  fields.text('phone').useLabel('Phone').useFormat('phone'),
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
  ]).useTitle('Customer details', { icon: 'customers' })
)

export default customers
