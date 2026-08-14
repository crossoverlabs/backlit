import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const active = fields.boolean('active', {
  label: 'Active',
  displayVariant: 'check',
})
const customers = defineResource('customers', [
  // [!code highlight]
  active.configure({ displayVariant: 'badge' }),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('active'))
    .withData({ active: true })
)

export default customers
