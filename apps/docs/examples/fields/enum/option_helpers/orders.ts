import {
  blocks,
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

orders.view('detail').use((_ctx, view) => {
  // [!code highlight:2]
  const values = status.getOptionValues()
  const labels = status.getOptionLabels()

  view.setDescription(
    `${labels.join(' or ')} (${values.join(', ')})`
  )
  return blocks
    .datalist({ status: 'shipped' })
    .setFields(orders.pick('status'))
})

export default orders
