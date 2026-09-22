import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('status', { label: 'Status' }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      reference: 'ORD-1042',
      status: 'Shipped',
      placedAt: '2026-08-12T09:30:00.000Z',
    })
    .setFields(
      orders.pick('reference', 'status', 'placedAt')
    )
    // [!code highlight]
    .peers(['reference', 'status'])
)

export default orders
