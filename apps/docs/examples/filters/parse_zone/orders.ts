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

const activity = orders
  .zone('activity', { filters: activityFilters })
  .use((ctx, zone) => {
    // [!code highlight]
    const { search } = ctx.parse(zone).filters.values

    return blocks
      .section('Activity')
      .setFilters(zone.state.filters)
      .setContent([
        blocks.callout(`Search: ${search ?? 'all activity'}`),
      ])
  })

orders.view('detail').use(() => blocks.embed(activity))

export default orders
