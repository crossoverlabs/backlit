import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  defineSorter,
  fields,
  filters,
} from '@backlit/sdk'
const orders = defineResource('orders', [
  fields.text('title'),
  fields.number('total'),
])
const rows = [
  { title: 'Order A', total: 12 },
  { title: 'Order B', total: 25 },
]
const search = defineFilters([filters.text('query')])
const paginator = definePaginator({ perPage: 10 })
const sorter = defineSorter({
  columns: orders.pick('title', 'total'),
})
// [!code highlight]
orders
  .view('list', { filters: search, paginator, sorter })
  .use((ctx, view) => {
    const state = ctx.parse(view)
    const selected = rows.filter((row) =>
      row.title.includes(state.filters.values.query ?? '')
    )
    selected.sort((left, right) => {
      for (const sort of state.sorter.values) {
        const a = left[sort.column]
        const b = right[sort.column]
        const comparison =
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : String(a).localeCompare(String(b))
        if (comparison !== 0)
          return sort.direction === 'asc'
            ? comparison
            : -comparison
      }
      return 0
    })
    const page = state.paginator.values
    const start = (page.page - 1) * page.perPage
    return blocks
      .panel([
        blocks
          .table(
            selected.slice(start, start + page.perPage)
          )
          .setFields(orders.pick('title', 'total'))
          .setPaginator(view.state.paginator, {
            total: selected.length,
          })
          .setSorter(view.state.sorter),
      ])
      .setFilters(view.state.filters)
  })
export default orders
