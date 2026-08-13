import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight:8]
  fields
    .boolean('verified')
    .setLabel('Verified')
    .setDescription(
      'The customer has confirmed their email address.'
    )
    .setDisplayHint('badge')
    .setInputHint('toggle'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified'))
    .withData({ verified: true })
)

export default customers
