import { charts, defineResource, fields, widget } from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', { format: 'currency', currency: 'USD' })

orders.view('overview', () =>
  // [!code highlight:6]
  widget()
    .setTitle('Total revenue')
    .setStat({ value: 48_120, field: revenue })
    .setChart(
      charts.sparkline([12, 18, 15, 22, 30], { label: 'Last 30 days' })
    )
)

export default orders
