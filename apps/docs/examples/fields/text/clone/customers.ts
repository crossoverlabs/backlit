import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const email = fields.text('email', {
  label: 'Email',
  displayVariant: 'email',
})
const customers = defineResource('customers', [
  // [!code highlight]
  email.configure({ label: 'Work email' }),
])

customers.view('detail', () =>
  datalist({ email: 'customer@example.com' }).setFields(
    customers.pick('email')
  )
)

export default customers
