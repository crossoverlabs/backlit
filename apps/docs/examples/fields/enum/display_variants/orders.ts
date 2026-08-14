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
  fields.enum('textStatus', options, {
    label: 'Text',
    // [!code highlight]
    displayVariant: 'text',
  }),
  fields.enum('badgeStatus', options, {
    label: 'Badge',
    // [!code highlight]
    displayVariant: 'badge',
  }),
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
