import {
  datalist,
  defineResource,
  fields,
  lookupVia,
} from '@backlit/sdk'

import { contactsLookup } from './contacts.ts'

const customers = defineResource('customers', [
  // [!code highlight:10]
  fields
    .text('email')
    .useLabel('Email')
    .useFormat('email')
    .useInputHint(
      lookupVia(contactsLookup, {
        display: ['name', 'email'],
        pick: 'email',
      })
    ),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('email'))
    .withData({ email: 'customer@example.com' })
)

export default customers
