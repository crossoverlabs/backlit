import {
  callout,
  defineResource,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view(
  'list',
  // [!code highlight:4]
  () => [
    section('Open orders'),
    callout('12 orders need attention.'),
  ]
)

export default orders
