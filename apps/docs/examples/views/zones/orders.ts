import {
  blocks,
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})

orders.view(
  'overview',
  // [!code highlight:6]
  () =>
    blocks.zone('revenue', () =>
      widget()
        .setTitle('Revenue')
        .setStat({ value: 48_120, field: revenue })
    )
)

export default orders
