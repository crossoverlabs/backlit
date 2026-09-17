import { defineResource, fields, widget } from '@backlit/sdk'

const orders = defineResource('orders', [])
const count = fields.number('count', { format: 'integer' })

orders.view('overview', () =>
  // [!code highlight:7]
  widget()
    .setTitle('Orders')
    .setStat({
      value: 1_204,
      field: count,
      description: '12% more than last month',
    })
)

export default orders
