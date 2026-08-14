import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
  fields.boolean('paid', {
    label: 'Paid',
    displayVariant: 'badge',
  }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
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
