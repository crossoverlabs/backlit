import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const options = [
  { value: 'pending', label: 'Pending', tone: 'warning' },
  { value: 'shipped', label: 'Shipped', tone: 'info' },
] as const

const orders = defineResource('orders', [
  fields
    .enum('textStatus', options)
    .useLabel('Text')
    // [!code highlight]
    .useDisplayHint('text'),
  fields
    .enum('badgeStatus', options)
    .useLabel('Badge')
    // [!code highlight]
    .useDisplayHint('badge'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('textStatus', 'badgeStatus'))
    .withData({
      textStatus: 'shipped',
      badgeStatus: 'shipped',
    })
)

export default orders
