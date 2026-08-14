import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const updatedAt = fields.date('updatedAt', {
  label: 'Updated',
  displayVariant: 'datetime',
})
const orders = defineResource('orders', [
  // [!code highlight]
  updatedAt.configure({ displayVariant: 'relative' }),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('updatedAt'))
    .withData({ updatedAt: '2026-08-13T09:30:00.000Z' })
)

export default orders
