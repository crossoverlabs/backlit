import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight:6]
  fields
    .text('email')
    .useLabel('Email')
    .useDescription('The address used for order updates.')
    .useFormat('email')
    .useInputHint('input'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('email'))
    .withData({ email: 'customer@example.com' })
)

export default customers
