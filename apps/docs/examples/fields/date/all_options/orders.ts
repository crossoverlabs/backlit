import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  // [!code highlight:8]
  fields.date('deliverBy', {
    label: 'Deliver by',
    description:
      'The carrier must deliver the order before this time.',
    displayVariant: 'datetime',
    inputVariant: 'picker',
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
