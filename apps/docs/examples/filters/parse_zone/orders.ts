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
  blocks.zone(
    'activity',
    { filters: activityFilters },
    (ctx, currentZone) => {
      // [!code highlight]
      const { search } =
        ctx.parse(currentZone).filters.values

      return blocks
        .section('Activity')
        .setFilters(currentZone.state.filters)
        .setContent([
          blocks.callout(
            `Search: ${search ?? 'all activity'}`
          ),
        ])
    }
  )
)

export default orders
