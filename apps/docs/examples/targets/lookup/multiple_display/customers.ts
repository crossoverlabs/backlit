import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
export const customers = defineResource('customers', [
  fields.number('id'),
  fields.text('name', { label: 'Name' }),
  fields.text('email', {
    label: 'Email',
    displayVariant: 'email',
  }),
])
export const customerPicker = customers.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(customers.pick('id', 'name', 'email'))
      .withData([])
)
