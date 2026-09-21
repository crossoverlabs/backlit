import {
  callout,
  defineResource,
  tab,
  tabs,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:4]
  tabs([
    tab('summary', 'Summary').setContent([
      callout('The totals.'),
    ]),
    tab('items', 'Items').setContent([
      callout('The lines.'),
    ]),
  ]).setDensity('compact')
)

export default orders
