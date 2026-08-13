import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const active = fields
  .boolean('active')
  .useLabel('Active')
  .useDisplayHint('check')
const customers = defineResource('customers', [
  // [!code highlight]
  active.clone().useDisplayHint('badge'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('active'))
    .withData({ active: true })
)

export default customers
