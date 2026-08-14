import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.boolean('active', { label: 'Active' }),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('active'))
    .withData({ active: true })
)

export default customers
