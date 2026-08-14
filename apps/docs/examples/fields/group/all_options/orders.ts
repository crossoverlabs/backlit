import {
  datalist,
  defineResource,
  fields,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
  fields.text('postcode'),
])

orders.view('detail', () =>
  panel([
    datalist()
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
      ])
      .withData({
        line1: '12 Market Street',
        city: 'London',
        postcode: 'SW1A 1AA',
      }),
  ]).setTitle('Delivery')
)

export default orders
