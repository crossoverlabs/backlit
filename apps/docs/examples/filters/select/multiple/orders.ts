import {
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  // [!code highlight:6]
  filters
    .select('status', [
      { value: 'open', label: 'Open' },
      { value: 'shipped', label: 'Shipped' },
    ])
    .useCardinality('many'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) => section('Orders').useFilters(view.filters)
)

export default orders
