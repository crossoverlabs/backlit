import { defineResource, fields, table } from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id', { label: 'ID' }),
  fields.text('reference', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.text('status', { label: 'Status' }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
])

orders.view('list', () =>
  table()
    // [!code highlight]
    .setFields(orders.pick('reference', 'status', 'total'))
    .withData([
      {
        id: 42,
        reference: 'ORD-1042',
        customer: 'A. Customer',
        status: 'Shipped',
        total: 149.5,
      },
    ])
)

export default orders
