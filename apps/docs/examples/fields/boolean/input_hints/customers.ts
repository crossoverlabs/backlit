import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields
    .boolean('verified')
    .setLabel('Verified')
    // [!code highlight]
    .setInputHint('checkbox'),
  fields
    .boolean('subscribed')
    .setLabel('Subscribed')
    // [!code highlight]
    .setInputHint('toggle'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified', 'subscribed'))
    .withData({ verified: true, subscribed: false })
)

export default customers
