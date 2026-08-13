import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .date('deliverOn')
    .useLabel('Deliver on')
    // [!code highlight]
    .useInputHint('picker'),
  fields
    .date('dispatchAt')
    .useLabel('Dispatch at')
    // [!code highlight]
    .useInputHint('input'),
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
