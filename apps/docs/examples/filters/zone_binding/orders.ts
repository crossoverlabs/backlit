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

// [!code highlight:9]
const activity = orders
  .zone('activity', { filters: activityFilters })
  .use((_ctx, zone) =>
    blocks
      .section('Activity')
      .setFilters(zone.state.filters)
      .setContent([blocks.table([]).setFields([])])
  )

orders.view('detail').use(() => blocks.embed(activity))

export default orders
