import {
  charts,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

const days = [
  { day: '2026-09-01', revenue: 1240, refunds: 80 },
  { day: '2026-09-02', revenue: 980, refunds: 0 },
  { day: '2026-09-03', revenue: 1510, refunds: 120 },
  { day: '2026-09-04', revenue: 1320, refunds: 40 },
  { day: '2026-09-05', revenue: 1780, refunds: 60 },
]

orders.view('overview').use(() =>
  // [!code highlight:13]
  widget()
    .setTitle('Revenue')
    .setDescription('Daily, this week')
    .setChart(
      charts
        .line(days)
        .setFields({
          x: fields.date('day', {
            label: 'Day',
            precision: 'day',
          }),
          series: [
            fields.number('revenue', {
              label: 'Revenue',
              format: 'currency',
              currency: 'USD',
            }),
            fields.number('refunds', {
              label: 'Refunds',
              format: 'currency',
              currency: 'USD',
            }),
          ],
        })
        .setOptions({ curveType: 'monotone' })
    )
)

export default orders
