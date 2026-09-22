import { blocks, defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action('create', z.object({})).use(() => {})

orders.view('overview').use(() => {
  // [!code highlight]
  const createAction = orders.getAction('create')
  return blocks.callout(
    `Registered action: ${createAction?.name}`
  )
})

export default orders
