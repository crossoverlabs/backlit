import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('name').useLabel('Name'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('name'))
    .withData({ name: 'A. Customer' })
)

export default customers
