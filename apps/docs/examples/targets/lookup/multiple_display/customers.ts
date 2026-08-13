import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:12]
export const customers = defineResource('customers', [
  fields.number('id'),
  fields.text('name').setLabel('Name'),
  fields.text('email').setLabel('Email').setFormat('email'),
])
export const customerPicker = customers.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(customers.pick('id', 'name', 'email'))
      .withData([])
)
