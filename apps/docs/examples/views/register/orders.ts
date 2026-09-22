import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight]
orders
  .view('list')
  .use(() => blocks.callout('Order list content'))

export default orders
