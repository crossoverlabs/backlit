import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .text('note')
    .setLabel('Courier note')
    // [!code highlight:3]
    .setDescription(
      'This text appears on the shipping label.'
    ),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('note'))
    .withData({ note: 'Leave the parcel at reception.' })
)

export default orders
