import { fields, defineResource } from '@backlit/sdk'

import { repositories } from '../container.ts'

/** The localities of the city. Properties sit in one; leads prefer several. */
const areas = defineResource('areas', [
  fields.text('id', { label: 'ID' }),
  fields.text('name', { label: 'Area' }),
  fields.text('city', { label: 'City' }),
])

/** Every locality as a closed list, for area pickers. */
export const areasLookup = areas.lookup('options').use(async (_, lookup) =>
  lookup.setFields(areas.pick('id', 'name')).withData(await repositories.areas.options()))

export default areas
