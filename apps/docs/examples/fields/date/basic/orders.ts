import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  // [!code highlight]
  fields.date('placedAt', { label: 'Placed' }),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('placedAt'))
    .withData({ placedAt: '2026-08-12T09:30:00.000Z' })
)

export default orders
