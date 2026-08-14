import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
  fields.text('postcode'),
])

orders.view('detail', () =>
  datalist()
    .setFields([
      fields
        // [!code highlight:4]
        .group(
          'address',
          orders.pick('line1', 'city', 'postcode'),
          { label: 'Address' }
        ),
    ])
    .withData({
      line1: '12 Market Street',
      city: 'London',
      postcode: 'SW1A 1AA',
    })
)

export default orders
