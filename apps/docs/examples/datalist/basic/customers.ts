import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
])

customers.view('detail', () =>
  // [!code highlight:6]
  datalist()
    .setFields(customers.pick('name', 'email'))
    .withData({
      name: 'A. Customer',
      email: 'customer@example.com',
    })
)

export default customers
