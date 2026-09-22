import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const customers = defineResource('customers', [
  // [!code highlight:6]
  fields.text('email', {
    label: 'Email',
    description: 'The address used for order updates.',
    format: 'email',
    inputVariant: 'input',
  }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ email: 'customer@example.com' })
      .setFields(customers.pick('email'))
  )

export default customers
