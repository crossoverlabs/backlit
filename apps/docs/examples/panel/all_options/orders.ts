import {
  callout,
  defineFilters,
  defineResource,
  filters,
  panel,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search activity'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    // [!code highlight:23]
    panel([
      callout(
        'This order left the warehouse at 09:30.'
      ).useTone('success'),
    ])
      .useTitle('Order 1042', { icon: 'orders' })
      .useDescription(
        'Placed by A. Customer on 12 August 2026.',
        {
          icon: 'activity',
        }
      )
      .useBadge('Shipped', {
        icon: 'shipping',
        tone: 'success',
      })
      .useFilters(view.filters)
      .useFootnote(
        'Carrier updates can take up to one hour.',
        {
          icon: 'activity',
        }
      )
)

export default orders
