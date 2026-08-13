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
  ]).setFootnote('Carrier updates can take up to one hour.')
)

export default orders
