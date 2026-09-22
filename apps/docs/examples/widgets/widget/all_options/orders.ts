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
  // [!code highlight:19]
  widget()
    .setTitle('Total revenue', {
      icon: 'circle-dollar-sign',
    })
    .setDescription('Last 30 days')
    .setStat({
      value: 48_120,
      field: revenue,
      prior: 42_964,
      delta: 'percent',
      tone: 'success',
      description: 'Ahead of the quarterly target',
      descriptionIcon: 'trending-up',
    })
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
    .setFootnote('Trending up this month', {
      icon: 'trending-up',
      tone: 'success',
    })
    .setCaption('Compared with the 30 days before')
)

export default orders
