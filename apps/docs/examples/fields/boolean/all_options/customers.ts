import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight:8]
  fields.boolean('verified', {
    label: 'Verified',
    description:
      'The customer has confirmed their email address.',
    displayVariant: 'badge',
    inputVariant: 'toggle',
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
