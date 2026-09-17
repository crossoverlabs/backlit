import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:6]
  panel([
    callout('This order is ready to ship.'),
  ]).setDescription(
    'Placed by A. Customer on 12 August 2026.',
    { icon: 'activity' }
  )
)

export default orders
