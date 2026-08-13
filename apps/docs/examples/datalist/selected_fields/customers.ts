import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.number('id').setLabel('ID'),
  fields.text('name').setLabel('Name'),
  fields.text('email').setLabel('Email').setFormat('email'),
  fields.text('phone').setLabel('Phone').setFormat('phone'),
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
