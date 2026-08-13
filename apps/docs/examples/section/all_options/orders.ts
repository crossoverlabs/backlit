import {
  callout,
  defineFilters,
  defineResource,
  filters,
  panel,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').useLabel('Search activity'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    // [!code highlight:15]
    section('Order activity')
      .useDescription(
        'Payment and shipment updates for this order.'
      )
      .useFilters(view.filters)
      .useContent([
        panel([
          callout('The order left the warehouse at 09:30.'),
        ]).useTitle('Timeline'),
      ])
      .useAside([
        panel([callout('A. Customer')]).useTitle(
          'Customer'
        ),
      ])
)

export default orders
