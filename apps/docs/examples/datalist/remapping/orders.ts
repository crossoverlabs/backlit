import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
  fields
    .boolean('paid')
    .useLabel('Paid')
    .useDisplayHint('badge'),
  fields
    .date('placedAt')
    .useLabel('Placed')
    .useFormat('date'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('total', 'paid', 'placedAt'))
    // [!code highlight:5]
    .withData({
      total: '149.50',
      paid: 1,
      placedAt: 1_775_987_400_000,
    })
)

export default orders
