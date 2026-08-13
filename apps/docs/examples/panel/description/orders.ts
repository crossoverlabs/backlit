import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:5]
  panel([
    callout('This order is ready to ship.'),
  ]).useDescription(
    'Placed by A. Customer on 12 August 2026.'
  )
)

export default orders
