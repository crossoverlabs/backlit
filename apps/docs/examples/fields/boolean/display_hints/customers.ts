import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields
    .boolean('verified')
    .useLabel('Verified')
    // [!code highlight]
    .useDisplayHint('check'),
  fields
    .boolean('subscribed')
    .useLabel('Subscribed')
    // [!code highlight]
    .useDisplayHint('badge'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified', 'subscribed'))
    .withData({ verified: true, subscribed: false })
)

export default customers
