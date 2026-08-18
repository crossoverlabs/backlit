import {
  callout,
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    section('Orders')
      // [!code highlight]
      .setFilters(view.state.filters)
      .setContent([
        callout('Three orders match the current search.'),
      ])
)

export default orders
