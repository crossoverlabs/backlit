import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.enum(
    'status',
    [
      { value: 'pending', label: 'Pending' },
      { value: 'shipped', label: 'Shipped' },
    ],
    {
      label: 'Status',
      // [!code highlight]
      description: 'The current fulfilment state.',
    }
  ),
])

orders
  .view('detail')
  .use(() =>
    blocks
      .datalist({ status: 'pending' })
      .setFields(orders.pick('status'))
  )

export default orders
