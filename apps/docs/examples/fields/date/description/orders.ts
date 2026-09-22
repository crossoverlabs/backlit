import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.date('deliverBy', {
    label: 'Deliver by',
    // [!code highlight:2]
    description:
      'The carrier must deliver the order before this time.',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      deliverBy: '2026-08-14T17:00:00.000Z',
    })
    .setFields(orders.pick('deliverBy'))
)

export default orders
