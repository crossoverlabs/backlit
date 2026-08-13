import {
  defineResource,
  fields,
  panel,
  table,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields.text('customer').useLabel('Customer'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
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
    .useTitle('Recent orders', { icon: 'orders' })
    .useDescription(
      'The latest orders from all sales channels.'
    )
)

export default orders
