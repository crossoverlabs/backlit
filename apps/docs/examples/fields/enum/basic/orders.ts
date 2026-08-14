import {
  datalist,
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

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('status'))
    .withData({ status: 'shipped' })
)

export default orders
