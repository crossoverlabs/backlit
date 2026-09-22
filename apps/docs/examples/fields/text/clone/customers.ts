import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const email = fields.text('email', {
  label: 'Email',
  format: 'email',
})
const customers = defineResource('customers', [
  // [!code highlight]
  email.configure({ label: 'Work email' }),
])

customers
  .view('detail')
  .use(() =>
    blocks
      .datalist({ email: 'customer@example.com' })
      .setFields(customers.pick('email'))
  )

export default customers
