import {
  charts,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'
const orders = defineResource('orders', [])
// [!code highlight]
orders.view('overview').use(() =>
  widget()
    .setTitle('Paid orders')
    .setChart(
      charts
        .sparkArea([
          { day: 'Mon', paid: 30 },
          { day: 'Tue', paid: 40 },
        ])
        .setFields({
          x: fields.text('day'),
          series: fields.number('paid', {
            label: 'Paid orders',
          }),
        })
        .setOptions({
          fill: 'solid',
          curveType: 'monotone',
        })
    )
)
export default orders
