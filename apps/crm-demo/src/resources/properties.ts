import { fields, defineResource } from '@backlit/sdk'

import areas from './areas.ts'
import agents from './agents.ts'
import { repositories } from '../container.ts'
import { listingType, propertyType, propertyStatus } from '../enums/main.ts'

/**
 * The inventory. The list, detail, and forms come later; this file holds
 * the fields other resources draw and the picker.
 */
const properties = defineResource('properties', [
  fields.text('id', { label: 'ID' }),
  fields.text('reference', { label: 'Ref' }),
  fields.text('title', { label: 'Property' }),
  fields.enum('propertyType', propertyType.options, { label: 'Type' }),
  fields.enum('listingType', listingType.options, { label: 'Listing', displayVariant: 'badge' }),
  fields.enum('status', propertyStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.number('price', {
    label: 'Price',
    displayVariant: { kind: 'currency', currency: 'INR' },
  }),
  fields.number('bedrooms', { label: 'Beds', displayVariant: 'integer' }),
  fields.number('builtAreaSqft', { label: 'Built-up (sq ft)', displayVariant: 'integer' }),
  fields.ref('area', () => areas, { label: 'Area', display: 'name' }),
  fields.ref('listingAgent', () => agents, { label: 'Agent', display: 'name' }),
])

/** Listings by reference, title, or address, for pickers. */
export const propertiesLookup = properties.lookup('picker', async (ctx, lookup) =>
  lookup
    .setFields(properties.pick('id', 'reference', 'title'))
    .withData(await repositories.properties.search(ctx.searchQuery))
)

export default properties
