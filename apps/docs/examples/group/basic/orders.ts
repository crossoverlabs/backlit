import { blocks, defineResource } from '@backlit/sdk'
const orders = defineResource('orders', [])
// [!code highlight]
orders
  .view('overview')
  .use(() =>
    blocks.group([
      blocks.callout('Orders are up to date.'),
      blocks.zone('activity', () =>
        blocks.callout('No new activity.')
      ),
    ])
  )
export default orders
