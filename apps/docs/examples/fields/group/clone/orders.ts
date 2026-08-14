import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const address = fields.group(
  'address',
  [fields.text('line1'), fields.text('city')],
  { label: 'Address' }
)

const orders = defineResource('orders', [])

orders.view('detail', () =>
  datalist()
    .setFields([
      // [!code highlight]
      address.configure({ label: 'Shipping address' }),
    ])
    .withData({ line1: '12 Market Street', city: 'London' })
)

export default orders
