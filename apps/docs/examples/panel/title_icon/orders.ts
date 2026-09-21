import {
  callout,
  defineResource,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:6]
  panel([callout('This order is ready to ship.')]).setTitle(
    'Order 1042',
    {
      icon: 'orders',
    }
  )
)

export default orders
