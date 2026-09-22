import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('recipient'),
  fields.text('line1'),
  fields.text('city'),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      recipient: 'A. Customer',
      line1: '12 Market Street',
      city: 'London',
    })
    .setFields([
      fields
        // [!code highlight:7]
        .group(
          'shipping',
          [
            ...orders.pick('recipient'),
            fields.group(
              'address',
              orders.pick('line1', 'city')
            ),
          ],
          { label: 'Shipping' }
        ),
    ])
)

export default orders
