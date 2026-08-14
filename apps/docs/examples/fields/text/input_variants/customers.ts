import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  fields.text('name', {
    label: 'Name',
    // [!code highlight]
    inputVariant: 'input',
  }),
  fields.text('notes', {
    label: 'Notes',
    // [!code highlight]
    inputVariant: 'textarea',
  }),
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
