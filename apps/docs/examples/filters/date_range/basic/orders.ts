import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  // [!code highlight]
  filters.dateRange('placed'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) =>
    blocks.section('Orders').setFilters(view.state.filters)
)

export default orders
