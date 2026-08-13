import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () =>
  callout('This order has already shipped.').useTitle('Shipped').useTone('warning').useIcon('truck')
)

export default orders
