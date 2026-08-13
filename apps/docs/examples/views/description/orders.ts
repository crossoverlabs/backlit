import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('list', (_ctx, view) => {
  // [!code highlight]
  view.useDescription('Review and manage customer orders.')

  return callout('Order list content')
})

export default orders
