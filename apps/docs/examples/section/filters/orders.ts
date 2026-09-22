import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
])

orders
  .view('detail', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks
      .section('Orders')
      // [!code highlight]
      .setFilters(view.state.filters)
      .setContent([
        blocks.callout(
          'Three orders match the current search.'
        ),
      ])
  )

export default orders
