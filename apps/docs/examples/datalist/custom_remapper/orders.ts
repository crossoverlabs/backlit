import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').useLabel('Order'),
  fields
    .date('placedAt')
    .useLabel('Placed')
    .useFormat('date'),
])

orders.view('detail', () =>
  datalist()
    .setFields(orders.pick('reference', 'placedAt'))
    .withData({
      reference: 'ORD-1042',
      placedAt: 1_775_987_400,
    })
    // [!code highlight:6]
    .useRemapper({
      date: (value) =>
        typeof value === 'number'
          ? new Date(value * 1000).toISOString()
          : null,
    })
)

export default orders
