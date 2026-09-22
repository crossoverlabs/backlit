import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:4]
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
  filters.toggle('paid').setLabel('Paid'),
])

orders
  .view('list', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks.section('Orders').setFilters(view.state.filters)
  )

export default orders
