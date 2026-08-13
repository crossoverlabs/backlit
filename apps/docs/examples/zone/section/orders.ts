import {
  defineResource,
  section,
  widgets,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  section('Sales').useContent([
    // [!code highlight:3]
    zone('revenue', () =>
      widgets.stat('Total revenue', '$48,120')
    ),
  ])
)

export default orders
