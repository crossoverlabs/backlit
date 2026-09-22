import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('list').use((_ctx, view) => {
  // [!code highlight]
  view.setDescription('Review and manage customer orders.')

  return blocks.callout('Order list content')
})

export default orders
