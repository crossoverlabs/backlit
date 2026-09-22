import {
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const count = fields.number('count', { format: 'integer' })

orders.view('overview').use(() =>
  // [!code highlight:3]
  widget()
    .setTitle('Open orders', { icon: 'package-open' })
    .setStat({ value: 128, field: count })
)

export default orders
