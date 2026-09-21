import {
  callout,
  defineResource,
  group,
  zone,
} from '@backlit/sdk'
const orders = defineResource('orders', [])
// [!code highlight]
orders.view('overview', () =>
  group([
    callout('Orders are up to date.'),
    zone('activity', () => callout('No new activity.')),
  ])
)
export default orders
