import {
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const count = fields.number('count', { format: 'integer' })
const rate = fields.number('rate', {
  format: 'percent',
  decimals: 1,
})

orders.view('overview').use(() => [
  // [!code highlight:14]
  widget().setTitle('Subscribers').setStat({
    value: 12_480,
    field: count,
    prior: 11_900,
    delta: 'percent',
    tone: 'success',
  }),
  widget().setTitle('Open rate').setStat({
    value: 0.42,
    field: rate,
    prior: 0.4,
    delta: 'absolute',
    tone: 'success',
  }),
])

export default orders
