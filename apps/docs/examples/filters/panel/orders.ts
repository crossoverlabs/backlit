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
  .view('list', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks
      .panel([])
      .setTitle('Orders')
      // [!code highlight]
      .setFilters(view.state.filters)
  )

export default orders
