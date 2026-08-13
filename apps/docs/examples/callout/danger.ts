import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () => callout('Payment failed.').useTone('danger'))

export default orders
