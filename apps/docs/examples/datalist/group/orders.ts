import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('recipient').setLabel('Recipient'),
  fields.text('line1').setLabel('Address line 1'),
  fields.text('city').setLabel('City'),
  fields.text('postcode').setLabel('Postcode'),
])

orders.view('detail', () =>
  datalist()
    .setFields([
      ...orders.pick('recipient'),
      fields
        // [!code highlight:4]
        .group(
          'address',
          orders.pick('line1', 'city', 'postcode')
        )
        .setLabel('Shipping address'),
    ])
    .withData({
      recipient: 'A. Customer',
      line1: '12 Market Street',
      city: 'London',
      postcode: 'SW1A 1AA',
    })
)

export default orders
