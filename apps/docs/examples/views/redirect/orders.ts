import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

const orderList = orders
  .view('list')
  .use(() => blocks.callout('Order list content'))

orders
  .view('legacy')
  .use((ctx) => ctx.redirectTo(orderList))

export default orders
