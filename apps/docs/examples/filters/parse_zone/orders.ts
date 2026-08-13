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
  filters.text('search').useLabel('Search activity'),
])

orders.view('detail', () =>
  zone(
    'activity',
    { filters: activityFilters },
    (ctx, currentZone) => {
      // [!code highlight]
      const { search } = ctx.parseFilters(
        currentZone.filters
      )

      return section('Activity')
        .useFilters(currentZone.filters)
        .useContent([
          callout(`Search: ${search ?? 'all activity'}`),
        ])
    }
  )
)

export default orders
