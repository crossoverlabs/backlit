import type { Defect } from '@backlit/sdk/types'
import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.number('total', {
    label: 'Total',
    format: 'currency',
    currency: 'USD',
  }),
])

orders.view('list').use(() =>
  blocks
    .table([
      { reference: 'ORD-1042', total: 149.5 },
      { reference: 'ORD-1043', total: 'not available' },
    ])
    .setFields(orders.pick('reference', 'total'))
    // [!code highlight]
    .onDefect((defect) => defects.add(defect))
)

export default orders
