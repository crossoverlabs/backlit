import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
const orders = defineResource('orders', [
  fields.date('at'),
  fields.text('title'),
  fields.text('body', { format: 'markdown' }),
])
const rows = [
  {
    at: '2026-09-01T10:00:00Z',
    title: 'Order received',
    body: '**Paid** in full.',
  },
]
// [!code highlight]
orders.view('activity').use(() =>
  blocks.timeline(rows).setFields({
    time: orders.get('at'),
    title: orders.get('title'),
  })
)
export default orders
