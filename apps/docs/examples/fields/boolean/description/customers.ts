import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields
    .boolean('verified')
    .setLabel('Verified')
    // [!code highlight:3]
    .setDescription(
      'The customer has confirmed their email address.'
    ),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified'))
    .withData({ verified: true })
)

export default customers
