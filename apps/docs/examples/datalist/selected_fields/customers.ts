import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.number('id').useLabel('ID'),
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
  fields.text('phone').useLabel('Phone').useFormat('phone'),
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
