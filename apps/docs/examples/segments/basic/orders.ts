import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'
const orders = defineResource('orders', [])
const status = defineFilters([
  filters.select('status', [
    { value: 'open', label: 'Open' },
    { value: 'closed', label: 'Closed' },
  ]),
])
// [!code highlight]
orders.view('list', { status }).use((_ctx, view) =>
  blocks.segments(view.state.status, {
    counts: { all: 12, open: 5, closed: 7 },
    tones: { open: 'info' },
    labels: { all: 'All orders' },
  })
)
export default orders
