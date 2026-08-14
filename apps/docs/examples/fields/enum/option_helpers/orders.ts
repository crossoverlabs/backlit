import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const status = fields.enum(
  'status',
  [
    { value: 'pending', label: 'Pending' },
    { value: 'shipped', label: 'Shipped' },
  ],
  { label: 'Status' }
)

const orders = defineResource('orders', [status])

orders.view('detail', (_ctx, view) => {
  // [!code highlight:2]
  const values = status.getOptionValues()
  const labels = status.getOptionLabels()

  view.setDescription(
    `${labels.join(' or ')} (${values.join(', ')})`
  )
  return datalist()
    .setFields(orders.pick('status'))
    .withData({ status: 'shipped' })
})

export default orders
