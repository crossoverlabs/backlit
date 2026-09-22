import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.text('status', { label: 'Status' }),
])

orders.view('list').use(() =>
  blocks
    .table([{ id: 42, customer: 'Acme', status: 'Open' }])
    // [!code highlight]
    .setFields(orders.pick('status', 'id'))
)

export default orders
