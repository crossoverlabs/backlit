import {
  datalist,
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

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified'))
    .withData({ verified: true })
)

export default customers
