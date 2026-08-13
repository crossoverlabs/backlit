import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const active = fields
  .boolean('active')
  .setLabel('Active')
  .setDisplayHint('check')
const customers = defineResource('customers', [
  // [!code highlight]
  active.clone().setDisplayHint('badge'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('active'))
    .withData({ active: true })
)

export default customers
