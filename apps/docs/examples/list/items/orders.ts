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
  blocks
    .list(rows, (item, row) => {
      item.setFields({
        title: orders.get('title'),
        meta:
          row.total > 20 ? orders.get('total') : undefined,
      })
    })
    .setDensity('compact')
)
export default orders
