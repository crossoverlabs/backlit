import {
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:4]
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search orders'),
  filters.toggle('paid').useLabel('Paid'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) => section('Orders').useFilters(view.filters)
)

export default orders
