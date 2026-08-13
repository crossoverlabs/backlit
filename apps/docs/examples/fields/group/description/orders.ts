import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
])

orders.view('detail', () =>
  datalist()
    .setFields([
      fields
        .group('address', orders.pick('line1', 'city'))
        .setLabel('Address')
        // [!code highlight:3]
        .setDescription(
          'The address printed on the shipping label.'
        ),
    ])
    .withData({ line1: '12 Market Street', city: 'London' })
)

export default orders
