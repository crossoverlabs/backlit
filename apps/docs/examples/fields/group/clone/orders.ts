import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const address = fields.group(
  'address',
  [fields.text('line1'), fields.text('city')],
  { label: 'Address' }
)

const orders = defineResource('orders', [])

orders.view('detail').use(() =>
  blocks
    .datalist({
      line1: '12 Market Street',
      city: 'London',
    })
    .setFields([
      // [!code highlight]
      address.configure({ label: 'Shipping address' }),
    ])
)

export default orders
