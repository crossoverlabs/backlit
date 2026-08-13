import {
  callout,
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search orders'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    section('Orders')
      // [!code highlight]
      .useFilters(view.filters)
      .useContent([
        callout('Three orders match the current search.'),
      ])
)

export default orders
