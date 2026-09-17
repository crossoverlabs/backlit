import { defineResource, fields } from '@backlit/sdk'

export const countries = defineResource('countries', [
  fields.text('code'),
  fields.text('name', { label: 'Name' }),
])

export const countryPicker = countries.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(countries.pick('code', 'name'))
      .withData([
        { code: 'US', name: 'United States' },
        { code: 'CA', name: 'Canada' },
      ])
)
