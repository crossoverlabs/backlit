import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight]
orders.view('list', () => callout('Order list content'))

export default orders
