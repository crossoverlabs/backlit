import {
  defineFilters,
  defineResource,
  filters,
  section,
  widgets,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
])

// [!code highlight:18]
orders.view(
  'detail',
  ['id'],
  { filters: orderFilters },
  (ctx, view) => {
    view
      .setTitle(`Order ${ctx.paramValues.id}`)
      .setDescription('Order status and totals.')

    return section('Summary')
      .setFilters(view.state.filters)
      .setContent([
        zone('total', () =>
          widgets.stat('Total', '$128.00')
        ),
      ])
  }
)

export default orders
