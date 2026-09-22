import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:11]
export const customers = defineResource('customers', [
  fields.number('id'),
  fields.text('name', { label: 'Name' }),
])
export const customerPicker = customers
  .lookup('picker')
  .use((_ctx, lookup) =>
    lookup
      .setFields(customers.pick('id', 'name'))
      .withData([])
  )
