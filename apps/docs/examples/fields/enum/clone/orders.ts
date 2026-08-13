import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const status = fields
  .enum('status', [
    { value: 'pending', label: 'Pending', tone: 'warning' },
    { value: 'shipped', label: 'Shipped', tone: 'info' },
  ])
  .setLabel('Status')
  .setDisplayHint('text')

const orders = defineResource('orders', [
  // [!code highlight]
  status.clone().setDisplayHint('badge'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('status'))
    .withData({ status: 'shipped' })
)

export default orders
