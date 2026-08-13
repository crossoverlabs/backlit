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
    .setDisplayHint('check'),
  fields
    .boolean('subscribed')
    .setLabel('Subscribed')
    // [!code highlight]
    .setDisplayHint('badge'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified', 'subscribed'))
    .withData({ verified: true, subscribed: false })
)

export default customers
