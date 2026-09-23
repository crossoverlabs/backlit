import {
  blocks,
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
  fields.enum('indicatorStatus', options, {
    label: 'Indicator',
    // [!code highlight]
    displayVariant: 'indicator',
  }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      textStatus: 'shipped',
      badgeStatus: 'shipped',
      indicatorStatus: 'shipped',
    })
    .setFields(
      orders.pick(
        'textStatus',
        'badgeStatus',
        'indicatorStatus'
      )
    )
)

export default orders
