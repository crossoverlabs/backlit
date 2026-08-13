import {
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search orders'),
])

// [!code highlight:5]
orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) => section('Orders').useFilters(view.filters)
)

export default orders
