import {
  callout,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

// [!code highlight:4]
const orders = defineResource('orders', [
  fields.number('id').setLabel('Order'),
  fields.text('customer').setLabel('Customer'),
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
orders.view('list', () => callout('Order list'))

orders.view('overview', () =>
  callout(
    `${orders.name}: ${orders.getView('list')?.name}, ${orders.getAction('create')?.name}, ${orders.getLookup('picker')?.name}`
  )
)

export default orders
