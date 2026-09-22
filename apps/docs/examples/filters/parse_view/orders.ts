import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
  filters.toggle('paid').setLabel('Paid'),
])

orders
  .view('list', { filters: orderFilters })
  .use((ctx, view) => {
    // [!code highlight]
    const { search, paid } = ctx.parse(view).filters.values

    return blocks
      .section('Orders')
      .setFilters(view.state.filters)
      .setContent([
        blocks.callout(
          `Search: ${search ?? 'all'}; paid: ${paid ?? 'all'}`
        ),
      ])
  })

export default orders
