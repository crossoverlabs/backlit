import type { Defect } from '@backlit/sdk/types'
import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const defects = new Set<Defect>()
const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.number('total', {
    label: 'Total',
    displayVariant: { kind: 'currency', currency: 'USD' },
  }),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('reference', 'total'))
    .withData({
      reference: 'ORD-1042',
      total: 'not available',
    })
    // [!code highlight]
    .onDefect((defect) => defects.add(defect))
)

export default orders
