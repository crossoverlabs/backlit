import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields
    .date('placedDate')
    .setLabel('Date')
    // [!code highlight]
    .setFormat('date'),
  fields
    .date('placedAt')
    .setLabel('Date and time')
    // [!code highlight]
    .setFormat('datetime'),
  fields
    .date('dispatchTime')
    .setLabel('Time')
    // [!code highlight]
    .setFormat('time'),
  fields
    .date('updatedAt')
    .setLabel('Relative')
    // [!code highlight]
    .setFormat('relative'),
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
