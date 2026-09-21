import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:7]
  panel([callout('This order is ready to ship.')]).setBadge(
    'Shipped',
    {
      icon: 'shipping',
      tone: 'success',
    }
  )
)

export default orders
