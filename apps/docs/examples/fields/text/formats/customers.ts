import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight]
  fields.text('email', {
    label: 'Email',
    format: 'email',
  }),
  fields.text('website', {
    label: 'Website',
    format: 'url',
  }),
  fields.text('phone', {
    label: 'Phone',
    format: 'phone',
  }),
  fields.text('notes', {
    label: 'Notes',
    format: 'markdown',
  }),
])

customers.view('detail').use(() =>
  blocks
    .datalist({
      email: 'customer@example.com',
      website: 'https://example.com',
      phone: '+1 202 555 0147',
      notes:
        'Prefers **email**. Ships to:\n\n- the office\n- the warehouse',
    })
    .setFields(
      customers.pick('email', 'website', 'phone', 'notes')
    )
)

export default customers
