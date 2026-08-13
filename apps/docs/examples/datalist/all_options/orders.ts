import type { Defect } from '@backlit/sdk/types'
import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields.text('status').useLabel('Status'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
  fields
    .date('placedAt')
    .useLabel('Placed')
    .useFormat('date'),
])

orders.view('detail', () =>
  // [!code highlight:23]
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
    .useRemapper({
      date: (value) =>
        typeof value === 'number'
          ? new Date(value * 1000).toISOString()
          : null,
    })
    .onDefect((defect) => defects.add(defect))
)

export default orders
