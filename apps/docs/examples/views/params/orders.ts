import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:3]
orders
  .view('detail', ['id'])
  .use((ctx) =>
    blocks.callout(`Order ${ctx.paramValues.id}`)
  )

export default orders
