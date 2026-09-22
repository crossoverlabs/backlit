import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.date('placedDate', {
    label: 'Date',
    // [!code highlight]
    displayVariant: 'date',
  }),
  fields.date('placedAt', {
    label: 'Date and time',
    // [!code highlight]
    displayVariant: 'datetime',
  }),
  fields.date('dispatchTime', {
    label: 'Time',
    // [!code highlight]
    displayVariant: 'time',
  }),
  fields.date('updatedAt', {
    label: 'Relative',
    // [!code highlight]
    displayVariant: 'relative',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      placedDate: '2026-08-12T09:30:00.000Z',
      placedAt: '2026-08-12T09:30:00.000Z',
      dispatchTime: '2026-08-12T16:45:00.000Z',
      updatedAt: '2026-08-13T09:30:00.000Z',
    })
    .setFields(
      orders.pick(
        'placedDate',
        'placedAt',
        'dispatchTime',
        'updatedAt'
      )
    )
)

export default orders
