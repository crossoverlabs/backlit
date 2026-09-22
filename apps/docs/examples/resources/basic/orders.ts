import { blocks, defineResource } from '@backlit/sdk'

// [!code highlight]
const orders = defineResource('orders', [])

orders
  .view('overview')
  .use(() =>
    blocks.callout('The orders resource is available.')
  )

export default orders
