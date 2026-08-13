import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
  fields.number('postcode').useFormat('integer'),
])

orders.view('detail', () =>
  datalist()
    .setFields([
      fields
        // [!code highlight:4]
        .group(
          'address',
          orders.pick('line1', 'city', 'postcode')
        )
        .useLabel('Address'),
    ])
    .withData({
      line1: '12 Market Street',
      city: 'London',
      postcode: '10001',
    })
)

export default orders
