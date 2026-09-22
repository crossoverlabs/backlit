import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:16]
export const customers = defineResource('customers', [
  fields.number('id'),
  fields.text('name'),
])
export const customerDetail = customers
  .view('detail', ['id'])
  .use(() => [])
export const customerPicker = customers
  .lookup('picker')
  .use((_ctx, lookup) =>
    lookup
      .setFields(customers.pick('id', 'name'))
      .withData([])
  )
