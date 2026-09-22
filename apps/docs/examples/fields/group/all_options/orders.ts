import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
  fields.text('postcode'),
])

orders.view('detail').use(() =>
  blocks
    .panel([
      blocks
        .datalist({
          line1: '12 Market Street',
          city: 'London',
          postcode: 'SW1A 1AA',
        })
        .setFields([
          fields
            // [!code highlight:4]
            .group(
              'address',
              orders.pick('line1', 'city', 'postcode'),
              {
                label: 'Shipping address',
                description:
                  'The address printed on the shipping label.',
              }
            ),
        ]),
    ])
    .setTitle('Delivery')
)

export default orders
