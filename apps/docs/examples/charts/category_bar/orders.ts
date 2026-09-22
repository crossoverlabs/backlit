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
        .categoryBar({ paid: 70, unpaid: 30 })
        .setFields({
          values: [
            fields.number('paid', { label: 'Paid' }),
            fields.number('unpaid', { label: 'Unpaid' }),
          ],
        })
        .setOptions({
          legendLayout: 'horizontal',
          marker: { value: 60, tooltip: 'Target' },
        })
    )
)
export default orders
