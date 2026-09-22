import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:16]
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search orders'),
  filters.toggle('paid').setLabel('Paid'),
  filters
    .select('status', [
      { value: 'open', label: 'Open' },
      { value: 'shipped', label: 'Shipped' },
      { value: 'cancelled', label: 'Cancelled' },
    ])
    .setLabel('Status')
    .setCardinality('many'),
  filters.dateRange('placed').setLabel('Order date'),
  filters
    .period('period', ['week', 'month', 'quarter', 'year'])
    .setLabel('Group by'),
])

orders
  .view('list', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks.section('Orders').setFilters(view.state.filters)
  )

export default orders
