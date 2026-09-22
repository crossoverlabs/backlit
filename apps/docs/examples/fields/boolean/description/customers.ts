import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.boolean('verified', {
    label: 'Verified',
    // [!code highlight:2]
    description:
      'The customer has confirmed their email address.',
  }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ verified: true })
      .setFields(customers.pick('verified'))
  )

export default customers
