import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view('list').use(() =>
  // [!code highlight:16]
  blocks
    .table([
      {
        reference: 'ORD-1042',
        customer: 'A. Customer',
        total: 149.5,
      },
      {
        reference: 'ORD-1043',
        customer: 'B. Customer',
        total: 89,
      },
    ])
    .setFields(
      orders.pick('reference', 'customer', 'total')
    )
)

export default orders
