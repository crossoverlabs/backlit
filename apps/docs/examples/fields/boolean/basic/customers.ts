import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.boolean('active', { label: 'Active' }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ active: true })
      .setFields(customers.pick('active'))
  )

export default customers
