import {
  blocks,
  defineFilters,
  defineResource,
  fields,
  filters,
  widget,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
])
const total = fields.number('total', {
  format: 'currency',
  currency: 'USD',
})

const orderTotal = orders
  .zone('total', ['id'])
  .use(() =>
    widget()
      .setTitle('Total')
      .setStat({ value: 128, field: total })
  )

// [!code highlight:14]
orders
  .view('detail', ['id'], { filters: orderFilters })
  .use((ctx, view) => {
    view
      .setTitle(`Order ${ctx.paramValues.id}`)
      .setDescription('Order status and totals.')

    return blocks
      .section('Summary')
      .setFilters(view.state.filters)
      .setContent([
        blocks.embed(orderTotal, [ctx.paramValues.id]),
      ])
  })

export default orders
