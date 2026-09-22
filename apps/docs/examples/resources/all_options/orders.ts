import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

// [!code highlight:4]
const orders = defineResource('orders', [
  fields.number('id', { label: 'Order' }),
  fields.text('customer', { label: 'Customer' }),
])

// [!code highlight]
orders.action('create', z.object({}), () => {})

// [!code highlight:5]
orders.lookup('picker', (_ctx, lookup) =>
  lookup
    .setFields(orders.pick('id', 'customer'))
    .withData([])
)

// [!code highlight]
orders.view('list', () => blocks.callout('Order list'))

orders.view('overview', () =>
  blocks.callout(
    `${orders.name}: ${orders.getView('list')?.name}, ${orders.getAction('create')?.name}, ${orders.getLookup('picker')?.name}`
  )
)

export default orders
