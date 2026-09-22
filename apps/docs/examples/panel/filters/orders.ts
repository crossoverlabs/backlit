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
    // [!code highlight:3]
    blocks
      .panel([
        blocks.callout(
          'Three orders match the current search.'
        ),
      ])
      .setFilters(view.state.filters)
  )

export default orders
