import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('name', { label: 'Name' }),
])

customers.view('detail', () =>
  datalist({ name: 'A. Customer' }).setFields(
    customers.pick('name')
  )
)

export default customers
