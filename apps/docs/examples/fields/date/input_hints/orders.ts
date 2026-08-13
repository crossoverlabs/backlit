import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .date('deliverOn')
    .setLabel('Deliver on')
    // [!code highlight]
    .setInputHint('picker'),
  fields
    .date('dispatchAt')
    .setLabel('Dispatch at')
    // [!code highlight]
    .setInputHint('input'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('deliverOn', 'dispatchAt'))
    .withData({
      deliverOn: '2026-08-14T00:00:00.000Z',
      dispatchAt: '2026-08-13T09:30:00.000Z',
    })
)

export default orders
