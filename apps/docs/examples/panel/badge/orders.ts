import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  panel([callout('This order is ready to ship.')]).useBadge(
    'Priority'
  )
)

export default orders
