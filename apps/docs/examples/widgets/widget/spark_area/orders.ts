import {
  charts,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})

orders.view('overview').use(() =>
  // [!code highlight:6]
  widget()
    .setTitle('Total revenue')
    .setStat({ value: 48_120, field: revenue })
    .setChart(
      charts
        .sparkArea([
          { day: 'Mon', revenue: 12 },
          { day: 'Tue', revenue: 18 },
          { day: 'Wed', revenue: 15 },
          { day: 'Thu', revenue: 22 },
          { day: 'Fri', revenue: 30 },
        ])
        .setFields({
          x: fields.text('day'),
          series: revenue,
        })
    )
)

export default orders
