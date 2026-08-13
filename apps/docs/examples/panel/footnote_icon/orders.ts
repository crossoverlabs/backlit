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
  ]).useFootnote(
    'Carrier updates can take up to one hour.',
    { icon: 'activity' }
  )
)

export default orders
