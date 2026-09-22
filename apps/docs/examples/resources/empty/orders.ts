import { blocks, defineResource } from '@backlit/sdk'

// [!code highlight]
const orders = defineResource('orders', [])

orders
  .view('overview')
  .use(() =>
    blocks.callout('A resource can have no fields.')
  )

export default orders
