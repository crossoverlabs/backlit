import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const activityFilters = defineFilters([
  filters.text('search').setLabel('Search activity'),
])

orders.view('detail').use(() =>
  // [!code highlight:8]
  blocks.zone(
    'activity',
    { filters: activityFilters },
    (_ctx, currentZone) =>
      blocks
        .section('Activity')
        .setFilters(currentZone.state.filters)
        .setContent([blocks.table([]).setFields([])])
  )
)

export default orders
