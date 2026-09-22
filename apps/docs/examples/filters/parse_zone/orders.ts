import {
  callout,
  defineFilters,
  defineResource,
  filters,
  section,
  zone,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const activityFilters = defineFilters([
  filters.text('search').setLabel('Search activity'),
])

orders.view('detail', () =>
  zone(
    'activity',
    { filters: activityFilters },
    (ctx, currentZone) => {
      // [!code highlight]
      const { search } =
        ctx.parse(currentZone).filters.values

      return section('Activity')
        .setFilters(currentZone.state.filters)
        .setContent([
          callout(`Search: ${search ?? 'all activity'}`),
        ])
    }
  )
)

export default orders
