import {
  datalist,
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

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified'))
    .withData({ verified: true })
)

export default customers
