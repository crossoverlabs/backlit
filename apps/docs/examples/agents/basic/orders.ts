import { blocks, defineResource } from '@backlit/sdk'
const orders = defineResource('orders', [])
// [!code highlight]
orders
  .view('detail', ['id'], (ctx) =>
    blocks.callout(`Order ${ctx.paramValues.id}`)
  )
  .setAgentOptions({
    description: 'Open one order by its identifier.',
  })
orders.view('tools', () =>
  blocks.callout(JSON.stringify(orders.toAgentTools()))
)
export default orders
