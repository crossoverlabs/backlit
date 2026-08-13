import type { Defect } from '@backlit/sdk/types'
import { defineResource, fields, table } from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields
    .date('placedAt')
    .useLabel('Placed')
    .useFormat('date'),
  fields
    .number('total')
    .useLabel('Total')
    .useFormat('currency'),
])

orders.view('list', () =>
  // [!code highlight:26]
  table()
    .setFields(
      orders.pick('reference', 'placedAt', 'total')
    )
    .withData([
      {
        reference: 'ORD-1042',
        placedAt: 1_775_987_400,
        total: '149.50',
      },
      {
        reference: 'ORD-1043',
        placedAt: 1_776_073_800,
        total: '89.00',
      },
    ])
    .withFooter([
      { label: 'Total', values: { total: '238.50' } },
    ])
    .useRemapper({
      date: (value) =>
        typeof value === 'number'
          ? new Date(value * 1000).toISOString()
          : null,
    })
    .onDefect((defect) => defects.add(defect))
)

export default orders
