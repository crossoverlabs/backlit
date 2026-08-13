import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields
    .text('name')
    .useLabel('Name')
    // [!code highlight]
    .useInputHint('input'),
  fields
    .text('notes')
    .useLabel('Notes')
    // [!code highlight]
    .useInputHint('textarea'),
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
