import type { Defect } from '@backlit/sdk/types'
import { defineResource, fields, table } from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
])

orders.view('list', () =>
  // [!code highlight:20]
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
    .onDefect((defect) => defects.add(defect))
)

export default orders
