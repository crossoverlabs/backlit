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
  filters.text('search').useLabel('Search orders'),
])

// [!code highlight:17]
orders.view(
  'detail',
  { params: ['id'], filters: orderFilters },
  (ctx, view) => {
    view
      .useTitle(`Order ${ctx.paramValues.id}`)
      .useDescription('Order status and totals.')

    return section('Summary')
      .useFilters(view.filters)
      .useContent([
        zone('total', () =>
          widgets.stat('Total', '$128.00')
        ),
      ])
  }
)

export default orders
