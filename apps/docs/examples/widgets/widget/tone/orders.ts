import {
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const revenue = fields.number('revenue', {
  format: 'currency',
  currency: 'USD',
})

orders.view('overview').use(() =>
  // [!code highlight:3]
  widget().setTitle('Net revenue').setStat({
    value: 45_700,
    field: revenue,
    tone: 'success',
  })
)

export default orders
