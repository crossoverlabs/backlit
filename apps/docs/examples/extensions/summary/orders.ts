import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { summary } from './summary.ts'
// [!code highlight]
summary()
const orders = defineResource('orders', [
  fields.text('title'),
  fields.text('note', { summaryVariant: 'excerpt' }),
])
orders.view('list').use(() =>
  blocks
    .table([
      {
        title: 'Order A',
        note: 'This note contains more than forty characters and is shortened on the server.',
      },
    ])
    .setFields(orders.pick('title', 'note'))
    .setRoles({ note: 'summary' })
)
export default orders
