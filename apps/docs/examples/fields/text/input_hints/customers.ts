import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields
    .text('name')
    .setLabel('Name')
    // [!code highlight]
    .setInputHint('input'),
  fields
    .text('notes')
    .setLabel('Notes')
    // [!code highlight]
    .setInputHint('textarea'),
])

customers.view('detail', () =>
  datalist()
    .setFields(customers.pick('name', 'notes'))
    .withData({
      name: 'A. Customer',
      notes: 'Prefers email contact.',
    })
)

export default customers
