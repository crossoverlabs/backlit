import { callout, defineResource } from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [])

orders.action('create', z.object({}), () => {})

orders.view('overview', () => {
  // [!code highlight]
  const createAction = orders.getAction('create')
  return callout(`Registered action: ${createAction?.name}`)
})

export default orders
