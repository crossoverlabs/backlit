import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  // [!code highlight:7]
  fields.enum(
    'status',
    [
      { value: 'pending', label: 'Pending' },
      { value: 'shipped', label: 'Shipped' },
      { value: 'delivered', label: 'Delivered' },
    ],
    { label: 'Status' }
  ),
])

orders
  .view('detail')
  .use(() =>
    blocks
      .datalist({ status: 'shipped' })
      .setFields(orders.pick('status'))
  )

export default orders
