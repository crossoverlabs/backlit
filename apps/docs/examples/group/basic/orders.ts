import { blocks, defineResource } from '@backlit/sdk'
const orders = defineResource('orders', [])
const activity = orders
  .zone('activity')
  .use(() => blocks.callout('No new activity.'))
// [!code highlight]
orders
  .view('overview')
  .use(() =>
    blocks.group([
      blocks.callout('Orders are up to date.'),
      blocks.embed(activity),
    ])
  )
export default orders
