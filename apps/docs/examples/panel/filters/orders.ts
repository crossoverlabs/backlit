import {
  callout,
  defineFilters,
  defineResource,
  filters,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    // [!code highlight:3]
    panel([
      callout('Three orders match the current search.'),
    ]).setFilters(view.state.filters)
)

export default orders
