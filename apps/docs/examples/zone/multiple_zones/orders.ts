import {
  defineResource,
  section,
  widgets,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('overview', () =>
  section('Sales').setContent([
    // [!code highlight:6]
    zone('revenue', () =>
      widgets.stat('Total revenue', '$48,120')
    ),
    zone('order-count', () =>
      widgets.stat('Orders', '1,204')
    ),
  ])
)

export default orders
