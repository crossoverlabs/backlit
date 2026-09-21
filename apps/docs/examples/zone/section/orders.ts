import {
  defineResource,
  fields,
  section,
  widget,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})

orders.view('overview', () =>
  section('Sales').setContent([
    // [!code highlight:5]
    zone('revenue', () =>
      widget()
        .setTitle('Total revenue')
        .setStat({ value: 48_120, field: revenue })
    ),
  ])
)

export default orders
