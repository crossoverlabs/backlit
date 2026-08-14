import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('recipient', { label: 'Recipient' }),
  fields.text('line1', { label: 'Address line 1' }),
  fields.text('city', { label: 'City' }),
  fields.text('postcode', { label: 'Postcode' }),
])

orders.view('detail', () =>
  datalist()
    .setFields([
      ...orders.pick('recipient'),
      fields
        // [!code highlight:4]
        .group(
          'address',
          orders.pick('line1', 'city', 'postcode'),
          { label: 'Shipping address' }
        ),
    ])
    .withData({
      recipient: 'A. Customer',
      line1: '12 Market Street',
      city: 'London',
      postcode: 'SW1A 1AA',
    })
)

export default orders
