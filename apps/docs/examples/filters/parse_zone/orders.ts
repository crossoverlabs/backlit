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
      const { search } = ctx.parseFilters(
        currentZone.filters
      )

      return section('Activity')
        .setFilters(currentZone.filters)
        .setContent([
          callout(`Search: ${search ?? 'all activity'}`),
        ])
    }
  )
)

export default orders
