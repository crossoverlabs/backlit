import {
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  // [!code highlight]
  filters.period('period', ['week', 'month', 'quarter']),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) =>
    section('Revenue').setFilters(view.state.filters)
)

export default orders
