import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:6]
  panel([callout('This order is ready to ship.')]).useBadge(
    'Standard',
    {
      tone: 'neutral',
    }
  )
)

export default orders
