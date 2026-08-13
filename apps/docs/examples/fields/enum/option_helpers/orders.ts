import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const status = fields
  .enum('status', [
    { value: 'pending', label: 'Pending' },
    { value: 'shipped', label: 'Shipped' },
  ])
  .useLabel('Status')

const orders = defineResource('orders', [status])

orders.view('detail', (_ctx, view) => {
  // [!code highlight:2]
  const values = status.getOptionValues()
  const labels = status.getOptionLabels()

  view.useDescription(
    `${labels.join(' or ')} (${values.join(', ')})`
  )
  return datalist()
    .setFields(orders.pick('status'))
    .withData({ status: 'shipped' })
})

export default orders
