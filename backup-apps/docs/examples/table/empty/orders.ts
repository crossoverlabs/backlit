import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view(
  'list',
  () =>
    table([]).setFields(
      orders.pick('reference', 'customer', 'total')
    )
  // [!code highlight]
)

export default orders
