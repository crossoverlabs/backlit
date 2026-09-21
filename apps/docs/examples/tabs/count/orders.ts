import {
  callout,
  defineResource,
  tab,
  tabs,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:9]
  tabs([
    tab('summary', 'Summary')
      .setIcon('receipt')
      .setContent([callout('The totals.')]),
    tab('items', 'Items')
      .setCount(4)
      .setContent([callout('The lines.')]),
    tab('returns', 'Returns')
      .setCount(1, { tone: 'danger', variant: 'badge' })
      .setContent([
        callout('One line came back.').setTone('danger'),
      ]),
  ])
)

export default orders
