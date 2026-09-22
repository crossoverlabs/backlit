import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
const orders = defineResource('orders', [
  fields.text('title'),
  fields.number('total'),
])
const rows = [
  { title: 'Order A', total: 12 },
  { title: 'Order B', total: 25 },
]
// [!code highlight]
orders.view('list').use(() =>
  blocks.list(rows).setFields({
    title: orders.get('title'),
    meta: orders.get('total'),
  })
)
export default orders
