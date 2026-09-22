import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
const orders = defineResource('orders', [
  // [!code highlight:3]
  fields.date('day', {
    precision: 'day',
    min: '2026-01-01',
    max: '2026-12-31',
  }),
  fields.date('at', {
    precision: 'datetime',
    timeZone: 'Asia/Kolkata',
    minuteStep: 15,
  }),
  fields.date('time', { precision: 'time' }),
])
orders.view('detail').use(() =>
  blocks
    .datalist({
      day: '2026-09-19',
      at: '2026-09-19T10:00:00Z',
      time: '15:30',
    })
    .setFields(orders.pick('day', 'at', 'time'))
)
export default orders
