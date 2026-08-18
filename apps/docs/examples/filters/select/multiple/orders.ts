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
    .setCardinality('many'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (_ctx, view) =>
    section('Orders').setFilters(view.state.filters)
)

export default orders
