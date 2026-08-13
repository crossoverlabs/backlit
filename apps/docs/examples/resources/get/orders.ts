import {
  callout,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.enum('status', [
    { value: 'open', label: 'Open' },
    { value: 'shipped', label: 'Shipped' },
  ]),
])

orders.view('overview', () => {
  // [!code highlight:2]
  const labels = orders.get('status').getOptionLabels()
  return callout(`Statuses: ${labels.join(', ')}`)
})

export default orders
