import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.boolean('verified', {
    label: 'Verified',
    // [!code highlight]
    inputVariant: 'checkbox',
  }),
  fields.boolean('subscribed', {
    label: 'Subscribed',
    // [!code highlight]
    inputVariant: 'toggle',
  }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ verified: true, subscribed: false })
      .setFields(customers.pick('verified', 'subscribed'))
  )

export default customers
