import type { Defect } from '@backlit/sdk/types'
import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view('list').use(() =>
  // [!code highlight:20]
  blocks
    .table([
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
    .setFields(
      orders.pick('reference', 'placedAt', 'total')
    )
    .withFooter([
      { label: 'Total', values: { total: '238.50' } },
    ])
    .onDefect((defect) => defects.add(defect))
)

export default orders
