import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('detail', () => callout('This order will ship without insurance.').useTone('warning'))

export default orders
