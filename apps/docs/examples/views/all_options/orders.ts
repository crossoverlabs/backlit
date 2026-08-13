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

// [!code highlight:17]
orders.view(
  'detail',
  { params: ['id'], filters: orderFilters },
  (ctx, view) => {
    view
      .setTitle(`Order ${ctx.paramValues.id}`)
      .setDescription('Order status and totals.')

    return section('Summary')
      .setFilters(view.filters)
      .setContent([
        zone('total', () =>
          widgets.stat('Total', '$128.00')
        ),
      ])
  }
)

export default orders
