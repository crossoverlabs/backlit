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

// [!code highlight:5]
orders
  .view('list', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks.section('Orders').setFilters(view.state.filters)
  )

export default orders
