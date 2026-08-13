import type { Defect } from '@backlit/sdk/types'
import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference').setLabel('Order'),
  fields.text('status').setLabel('Status'),
  fields
    .number('total')
    .setLabel('Total')
    .setFormat('currency'),
  fields
    .date('placedAt')
    .setLabel('Placed')
    .setFormat('date'),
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
    .setRemapper({
      date: (value) =>
        typeof value === 'number'
          ? new Date(value * 1000).toISOString()
          : null,
    })
    .onDefect((defect) => defects.add(defect))
)

export default orders
