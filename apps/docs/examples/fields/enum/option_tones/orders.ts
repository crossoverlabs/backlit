import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.enum(
    'status',
    [
      // [!code highlight]
      { value: 'draft', label: 'Draft', tone: 'neutral' },
      {
        value: 'processing',
        label: 'Processing',
        // [!code highlight]
        tone: 'info',
      },
      {
        value: 'delivered',
        label: 'Delivered',
        // [!code highlight]
        tone: 'success',
      },
      {
        value: 'delayed',
        label: 'Delayed',
        // [!code highlight]
        tone: 'warning',
      },
      {
        value: 'cancelled',
        label: 'Cancelled',
        // [!code highlight]
        tone: 'danger',
      },
    ],
    { label: 'Status', displayVariant: 'badge' }
  ),
])

orders
  .view('detail')
  .use(() =>
    blocks
      .datalist({ status: 'delayed' })
      .setFields(orders.pick('status'))
  )

export default orders
