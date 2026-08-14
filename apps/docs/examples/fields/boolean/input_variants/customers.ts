import {
  datalist,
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

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified', 'subscribed'))
    .withData({ verified: true, subscribed: false })
)

export default customers
