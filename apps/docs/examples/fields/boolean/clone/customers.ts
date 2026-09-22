import {
  blocks,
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
  blocks
    .datalist({ active: true })
    .setFields(customers.pick('active'))
)

export default customers
