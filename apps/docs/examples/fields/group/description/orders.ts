import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.text('line1'),
  fields.text('city'),
])

orders.view('detail').use(() =>
  blocks
    .datalist({
      line1: '12 Market Street',
      city: 'London',
    })
    .setFields([
      fields.group(
        'address',
        orders.pick('line1', 'city'),
        {
          label: 'Address',
          // [!code highlight:2]
          description:
            'The address printed on the shipping label.',
        }
      ),
    ])
)

export default orders
