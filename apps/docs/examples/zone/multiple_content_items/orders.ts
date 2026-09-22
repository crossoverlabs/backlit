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
const count = fields.number('count', { format: 'integer' })
const rate = fields.number('rate', {
  format: 'percent',
  decimals: 1,
})

orders.view('overview').use(() =>
  // [!code highlight:5]
  blocks.zone('sales', () => [
    widget()
      .setTitle('Total revenue')
      .setStat({ value: 48_120, field: revenue }),
    widget()
      .setTitle('Orders')
      .setStat({ value: 1_204, field: count }),
    widget()
      .setTitle('Refund rate')
      .setStat({ value: 0.018, field: rate }),
  ])
)

export default orders
