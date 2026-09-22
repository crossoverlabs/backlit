import {
  blocks,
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

customers.view('detail').use(() =>
  blocks
    .datalist({
      name: 'A. Customer',
      notes: 'Prefers email contact.',
    })
    .setFields(customers.pick('name', 'notes'))
)

export default customers
