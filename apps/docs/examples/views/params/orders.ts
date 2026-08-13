import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:3]
orders.view('detail', { params: ['id'] }, (ctx) =>
  callout(`Order ${ctx.paramValues.id}`)
)

export default orders
