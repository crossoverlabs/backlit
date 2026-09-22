import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('name', { label: 'Name' }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ name: 'A. Customer' })
      .setFields(customers.pick('name'))
  )

export default customers
