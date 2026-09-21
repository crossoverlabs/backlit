import {
  defineFilters,
  defineResource,
  filters,
  section,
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

properties.view(
  'list',
  { filters: propertyFilters },
  (_ctx, view) =>
    section('Properties').setFilters(view.state.filters)
)

export default properties
