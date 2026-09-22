import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const properties = defineResource('properties', [])
const propertyFilters = defineFilters([
  // [!code highlight]
  filters.numberRange('price', {
    min: 0,
    max: 50_000_000,
    step: 100_000,
  }),
])

properties
  .view('list', { filters: propertyFilters })
  .use((_ctx, view) =>
    blocks
      .section('Properties')
      .setFilters(view.state.filters)
  )

export default properties
