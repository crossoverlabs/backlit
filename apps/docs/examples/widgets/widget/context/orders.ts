import {
  defineResource,
  fields,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const count = fields.number('count', { format: 'integer' })

orders.view('overview').use(() =>
  // [!code highlight:9]
  widget()
    .setTitle('Subscribers', { icon: 'users' })
    .setDescription('Last 30 days')
    .setStat({
      value: 12_480,
      field: count,
      prior: 11_900,
      delta: 'percent',
    })
    .setFootnote('Trending up this month', {
      icon: 'trending-up',
      tone: 'success',
    })
    .setCaption('Compared with the 30 days before')
)

export default orders
