import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const status = fields.enum(
  'status',
  [
    { value: 'pending', label: 'Pending', tone: 'warning' },
    { value: 'shipped', label: 'Shipped', tone: 'info' },
  ],
  { label: 'Status', displayVariant: 'text' }
)

const orders = defineResource('orders', [
  // [!code highlight]
  status.configure({ displayVariant: 'badge' }),
])

orders
  .view('detail')
  .use(() =>
    blocks
      .datalist({ status: 'shipped' })
      .setFields(orders.pick('status'))
  )

export default orders
