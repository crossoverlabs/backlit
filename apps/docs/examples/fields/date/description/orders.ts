import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .date('deliverBy')
    .setLabel('Deliver by')
    // [!code highlight:3]
    .setDescription(
      'The carrier must deliver the order before this time.'
    ),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('deliverBy'))
    .withData({ deliverBy: '2026-08-14T17:00:00.000Z' })
)

export default orders
