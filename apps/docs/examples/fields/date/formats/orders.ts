import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .date('placedDate')
    .useLabel('Date')
    // [!code highlight]
    .useFormat('date'),
  fields
    .date('placedAt')
    .useLabel('Date and time')
    // [!code highlight]
    .useFormat('datetime'),
  fields
    .date('dispatchTime')
    .useLabel('Time')
    // [!code highlight]
    .useFormat('time'),
  fields
    .date('updatedAt')
    .useLabel('Relative')
    // [!code highlight]
    .useFormat('relative'),
])

orders.view('detail', () =>
  datalist()
    .setFields(
      orders.pick(
        'placedDate',
        'placedAt',
        'dispatchTime',
        'updatedAt'
      )
    )
    .withData({
      placedDate: '2026-08-12T09:30:00.000Z',
      placedAt: '2026-08-12T09:30:00.000Z',
      dispatchTime: '2026-08-12T16:45:00.000Z',
      updatedAt: '2026-08-13T09:30:00.000Z',
    })
)

export default orders
