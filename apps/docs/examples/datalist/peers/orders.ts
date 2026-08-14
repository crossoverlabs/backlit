import {
  datalist,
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

orders.view('detail', () =>
  datalist()
    .setFields(
      orders.pick('reference', 'status', 'placedAt')
    )
    .withData({
      reference: 'ORD-1042',
      status: 'Shipped',
      placedAt: '2026-08-12T09:30:00.000Z',
    })
    // [!code highlight]
    .peers(['reference', 'status'])
)

export default orders
