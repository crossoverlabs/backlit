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
    .useInputHint('checkbox'),
  fields
    .boolean('subscribed')
    .useLabel('Subscribed')
    // [!code highlight]
    .useInputHint('toggle'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('verified', 'subscribed'))
    .withData({ verified: true, subscribed: false })
)

export default customers
