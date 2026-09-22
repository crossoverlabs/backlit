import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  // [!code highlight:6]
  filters
    .select('status', [
      { value: 'open', label: 'Open' },
      { value: 'shipped', label: 'Shipped' },
    ])
    .setCardinality('many'),
])

orders
  .view('list', { filters: orderFilters })
  .use((_ctx, view) =>
    blocks.section('Orders').setFilters(view.state.filters)
  )

export default orders
