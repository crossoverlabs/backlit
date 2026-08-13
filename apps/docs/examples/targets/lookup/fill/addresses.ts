import { defineResource, fields } from '@backlit/sdk'

// [!code highlight:14]
const addresses = defineResource('addresses', [
  fields.text('postcode'),
  fields.text('city'),
  fields.text('country'),
])
export const addressPicker = addresses.lookup(
  'picker',
  (_ctx, lookup) =>
    lookup
      .setFields(
        addresses.pick('postcode', 'city', 'country')
      )
      .withData([])
)
