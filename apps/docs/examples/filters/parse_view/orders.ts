import {
  callout,
  defineFilters,
  defineResource,
  filters,
  section,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
  filters.toggle('paid').setLabel('Paid'),
])

orders.view(
  'list',
  { filters: orderFilters },
  (ctx, view) => {
    // [!code highlight]
    const { search, paid } = ctx.parse(view).filters.values

    return section('Orders')
      .setFilters(view.state.filters)
      .setContent([
        callout(
          `Search: ${search ?? 'all'}; paid: ${paid ?? 'all'}`
        ),
      ])
  }
)

export default orders
