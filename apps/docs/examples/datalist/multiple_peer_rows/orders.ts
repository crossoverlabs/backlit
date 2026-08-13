import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference').setLabel('Order'),
  fields.text('status').setLabel('Status'),
  fields.text('carrier').setLabel('Carrier'),
  fields.text('tracking').setLabel('Tracking number'),
])

orders.view('detail', () =>
  datalist()
    .setFields(
      orders.pick(
        'reference',
        'status',
        'carrier',
        'tracking'
      )
    )
    .withData({
      reference: 'ORD-1042',
      status: 'Shipped',
      carrier: 'Parcel Post',
      tracking: 'PP-1042-2026',
    })
    // [!code highlight:4]
    .peers(['reference', 'status'], ['carrier', 'tracking'])
)

export default orders
