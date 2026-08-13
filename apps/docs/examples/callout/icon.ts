import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () => callout('This order has already shipped.').useIcon('truck'))

export default orders
