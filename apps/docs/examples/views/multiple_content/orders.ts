import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders
  .view('list')
  .use(() => [
    blocks.section('Open orders'),
    blocks.callout('12 orders need attention.'),
  ])

export default orders
