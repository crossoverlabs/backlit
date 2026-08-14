import type { Defect } from '@backlit/sdk/types'
import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('status', { label: 'Status' }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
])

orders.view('detail', () =>
  // [!code highlight:17]
  datalist()
    .setFields(
      orders.pick(
        'reference',
        'status',
        'total',
        'placedAt'
      )
    )
    .withData({
      reference: 'ORD-1042',
      status: 'Shipped',
      total: '149.50',
      placedAt: 1_775_987_400,
    })
    .peers(['reference', 'status'], ['total', 'placedAt'])
    .onDefect((defect) => defects.add(defect))
)

export default orders
