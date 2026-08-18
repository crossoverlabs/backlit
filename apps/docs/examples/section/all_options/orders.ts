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
  filters.text('search').setLabel('Search activity'),
])

orders.view(
  'detail',
  { filters: orderFilters },
  (_ctx, view) =>
    // [!code highlight:15]
    section('Order activity')
      .setDescription(
        'Payment and shipment updates for this order.'
      )
      .setFilters(view.state.filters)
      .setContent([
        panel([
          callout('The order left the warehouse at 09:30.'),
        ]).setTitle('Timeline'),
      ])
      .setAside([
        panel([callout('A. Customer')]).setTitle(
          'Customer'
        ),
      ])
)

export default orders
