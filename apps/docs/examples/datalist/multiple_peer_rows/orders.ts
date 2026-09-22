import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('reference', { label: 'Order' }),
  fields.text('status', { label: 'Status' }),
  fields.text('carrier', { label: 'Carrier' }),
  fields.text('tracking', { label: 'Tracking number' }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      reference: 'ORD-1042',
      status: 'Shipped',
      carrier: 'Parcel Post',
      tracking: 'PP-1042-2026',
    })
    .setFields(
      orders.pick(
        'reference',
        'status',
        'carrier',
        'tracking'
      )
    )
    // [!code highlight:4]
    .peers(['reference', 'status'], ['carrier', 'tracking'])
)

export default orders
