import {
  blocks,
  defineResource,
  fields,
  remappers,
} from '@backlit/sdk'

// [!code highlight:6]
remappers.registerRemappers('display', {
  date: (value) =>
    typeof value === 'number'
      ? new Date(value * 1000).toISOString()
      : null,
})

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.date('placedAt', {
    label: 'Placed',
    displayVariant: 'date',
  }),
])

orders.view('list').use(() =>
  blocks
    .table([
      { reference: 'ORD-1042', placedAt: 1_775_987_400 },
      { reference: 'ORD-1043', placedAt: 1_776_073_800 },
    ])
    .setFields(orders.pick('reference', 'placedAt'))
)

export default orders
