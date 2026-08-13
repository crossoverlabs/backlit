import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
export const customers = defineResource('customers', [
  fields.number('id'),
  fields.text('name').useLabel('Name'),
  fields.text('email').useLabel('Email').useFormat('email'),
])
export const customerPicker = customers.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(customers.pick('id', 'name', 'email'))
      .withData([])
)
