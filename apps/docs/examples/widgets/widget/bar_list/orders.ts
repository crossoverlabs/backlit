import {
  charts,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

const sources = [
  { source: 'Search', count: 412 },
  { source: 'Referral', count: 231 },
  { source: 'Direct', count: 128 },
]

orders.view('overview').use(() =>
  // [!code highlight:9]
  widget()
    .setTitle('Orders by source')
    .setChart(
      charts.barList(sources).setFields({
        label: fields.text('source', { label: 'Source' }),
        value: fields.number('count', {
          label: 'Orders',
          format: 'integer',
        }),
      })
    )
)

export default orders
