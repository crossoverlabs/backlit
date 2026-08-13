import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .enum('status', [
      { value: 'pending', label: 'Pending' },
      { value: 'shipped', label: 'Shipped' },
    ])
    .useLabel('Status')
    // [!code highlight]
    .useDescription('The current fulfilment state.'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('status'))
    .withData({ status: 'pending' })
)

export default orders
