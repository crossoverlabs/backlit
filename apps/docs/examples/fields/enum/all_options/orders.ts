import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  // [!code highlight:21]
  fields.enum(
    'status',
    [
      {
        value: 'pending',
        label: 'Pending',
        tone: 'warning',
      },
      { value: 'shipped', label: 'Shipped', tone: 'info' },
      {
        value: 'delivered',
        label: 'Delivered',
        tone: 'success',
      },
    ],
    {
      label: 'Status',
      description:
        'Select all states that apply to this order.',
      displayVariant: 'badge',
      inputVariant: 'checkboxes',
      cardinality: 'many',
    }
  ),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('status'))
    .withData({ status: ['shipped', 'delivered'] })
)

export default orders
