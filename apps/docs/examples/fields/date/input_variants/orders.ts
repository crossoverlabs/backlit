import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.date('deliverOn', {
    label: 'Deliver on',
    // [!code highlight]
    inputVariant: 'picker',
  }),
  fields.date('dispatchAt', {
    label: 'Dispatch at',
    // [!code highlight]
    inputVariant: 'input',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      deliverOn: '2026-08-14T00:00:00.000Z',
      dispatchAt: '2026-08-13T09:30:00.000Z',
    })
    .setFields(orders.pick('deliverOn', 'dispatchAt'))
)

export default orders
