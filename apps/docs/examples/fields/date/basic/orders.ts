import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  // [!code highlight]
  fields.date('placedAt', { label: 'Placed' }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      placedAt: '2026-08-12T09:30:00.000Z',
    })
    .setFields(orders.pick('placedAt'))
)

export default orders
