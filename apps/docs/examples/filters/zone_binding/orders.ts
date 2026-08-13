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
  filters.text('search').setLabel('Search activity'),
])

orders.view('detail', () =>
  // [!code highlight:8]
  zone(
    'activity',
    { filters: activityFilters },
    (_ctx, currentZone) =>
      section('Activity')
        .setFilters(currentZone.filters)
        .setContent([table().setFields([]).withData([])])
  )
)

export default orders
