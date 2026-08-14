import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('recipient'),
  fields.text('line1'),
  fields.text('city'),
])

orders.view('detail', () =>
  datalist()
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
    .withData({
      recipient: 'A. Customer',
      line1: '12 Market Street',
      city: 'London',
    })
)

export default orders
