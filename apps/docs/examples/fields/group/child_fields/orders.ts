import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
  fields.number('postcode', { format: 'integer' }),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      line1: '12 Market Street',
      city: 'London',
      postcode: '10001',
    })
    .setFields([
      fields
        // [!code highlight:4]
        .group(
          'address',
          orders.pick('line1', 'city', 'postcode'),
          { label: 'Address' }
        ),
    ])
)

export default orders
