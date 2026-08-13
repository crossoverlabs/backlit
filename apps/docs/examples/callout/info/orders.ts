import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  // [!code highlight:3]
  callout('Tracking can take one hour to appear.').useTone(
    'info'
  )
)

export default orders
