import {
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:16]
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search orders'),
  filters.toggle('paid').useLabel('Paid'),
  filters
    .select('status', [
      { value: 'open', label: 'Open' },
      { value: 'shipped', label: 'Shipped' },
      { value: 'cancelled', label: 'Cancelled' },
    ])
    .useLabel('Status')
    .useCardinality('many'),
  filters.dateRange('placed').useLabel('Order date'),
  filters
    .period('period', ['week', 'month', 'quarter', 'year'])
    .useLabel('Group by'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) => section('Orders').useFilters(view.filters)
)

export default orders
