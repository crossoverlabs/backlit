import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name').setLabel('Name'),
  fields.text('email').setLabel('Email').setFormat('email'),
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
