import {
  defineFilters,
  defineResource,
  filters,
  section,
  table,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const activityFilters = defineFilters([
  filters.text('search').useLabel('Search activity'),
])

orders.view('detail', () =>
  // [!code highlight:8]
  zone(
    'activity',
    { filters: activityFilters },
    (_ctx, currentZone) =>
      section('Activity')
        .useFilters(currentZone.filters)
        .useContent([table().setFields([]).withData([])])
  )
)

export default orders
