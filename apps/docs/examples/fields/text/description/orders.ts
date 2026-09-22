import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('note', {
    label: 'Courier note',
    // [!code highlight]
    description: 'This text appears on the shipping label.',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      note: 'Leave the parcel at reception.',
    })
    .setFields(orders.pick('note'))
)

export default orders
