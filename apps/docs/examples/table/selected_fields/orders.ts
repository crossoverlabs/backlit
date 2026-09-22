import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id', { label: 'ID' }),
  fields.text('reference', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.text('status', { label: 'Status' }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view('list').use(() =>
  blocks
    .table([
      {
        id: 42,
        reference: 'ORD-1042',
        customer: 'A. Customer',
        status: 'Shipped',
        total: 149.5,
      },
    ])
    // [!code highlight]
    .setFields(orders.pick('reference', 'status', 'total'))
)

export default orders
