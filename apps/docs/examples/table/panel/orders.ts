import {
  defineResource,
  fields,
  panel,
  table,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
])

orders.view('list', () =>
  // [!code highlight:18]
  panel([
    table()
      .setFields(
        orders.pick('reference', 'customer', 'total')
      )
      .withData([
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
      ]),
  ])
    .setTitle('Recent orders', { icon: 'orders' })
    .setDescription(
      'The latest orders from all sales channels.'
    )
)

export default orders
