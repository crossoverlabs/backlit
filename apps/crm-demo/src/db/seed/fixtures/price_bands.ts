import type { AreaTier, PriceBand } from '../../../types.ts'
import type { ExtractEnumValue } from '../../../types.ts'
import type { propertyType, listingType } from '../../../enums/main.ts'

type PropertyTypeValue = ExtractEnumValue<typeof propertyType>
type ListingTypeValue = ExtractEnumValue<typeof listingType>

const lakh = 100_000
const crore = 10_000_000

/**
 * Price bands in rupees by listing type, property type, and area tier.
 * Sale bands are total prices. Rent bands are monthly rents. A property
 * type missing from a listing type is not offered that way: a plot is not
 * rented.
 */
export const priceBands: Record<
  ListingTypeValue,
  Partial<Record<PropertyTypeValue, Record<AreaTier, PriceBand>>>
> = {
  sale: {
    apartment: {
      premium: { min: 3 * crore, max: 12 * crore },
      mid: { min: 1.2 * crore, max: 3.5 * crore },
      emerging: { min: 60 * lakh, max: 1.8 * crore },
    },
    builder_floor: {
      premium: { min: 3 * crore, max: 7 * crore },
      mid: { min: 1.5 * crore, max: 3.5 * crore },
      emerging: { min: 80 * lakh, max: 1.8 * crore },
    },
    house: {
      premium: { min: 8 * crore, max: 25 * crore },
      mid: { min: 4 * crore, max: 10 * crore },
      emerging: { min: 2 * crore, max: 5 * crore },
    },
    villa: {
      premium: { min: 10 * crore, max: 30 * crore },
      mid: { min: 5 * crore, max: 12 * crore },
      emerging: { min: 2.5 * crore, max: 6 * crore },
    },
    townhouse: {
      premium: { min: 4 * crore, max: 9 * crore },
      mid: { min: 2 * crore, max: 5 * crore },
      emerging: { min: 1.2 * crore, max: 3 * crore },
    },
    plot: {
      premium: { min: 8 * crore, max: 30 * crore },
      mid: { min: 3 * crore, max: 10 * crore },
      emerging: { min: 1 * crore, max: 4 * crore },
    },
    office: {
      premium: { min: 2 * crore, max: 8 * crore },
      mid: { min: 1 * crore, max: 3 * crore },
      emerging: { min: 50 * lakh, max: 1.5 * crore },
    },
    retail: {
      premium: { min: 2 * crore, max: 6 * crore },
      mid: { min: 80 * lakh, max: 2.5 * crore },
      emerging: { min: 40 * lakh, max: 1.2 * crore },
    },
    warehouse: {
      premium: { min: 3 * crore, max: 8 * crore },
      mid: { min: 2 * crore, max: 6 * crore },
      emerging: { min: 1.5 * crore, max: 4 * crore },
    },
  },
  rent: {
    apartment: {
      premium: { min: 80_000, max: 3 * lakh },
      mid: { min: 35_000, max: 90_000 },
      emerging: { min: 18_000, max: 40_000 },
    },
    builder_floor: {
      premium: { min: 60_000, max: 2 * lakh },
      mid: { min: 30_000, max: 70_000 },
      emerging: { min: 15_000, max: 35_000 },
    },
    house: {
      premium: { min: 2 * lakh, max: 6 * lakh },
      mid: { min: 1 * lakh, max: 2.5 * lakh },
      emerging: { min: 50_000, max: 1.2 * lakh },
    },
    villa: {
      premium: { min: 2.5 * lakh, max: 7 * lakh },
      mid: { min: 1.2 * lakh, max: 3 * lakh },
      emerging: { min: 60_000, max: 1.5 * lakh },
    },
    townhouse: {
      premium: { min: 1 * lakh, max: 2.5 * lakh },
      mid: { min: 50_000, max: 1.2 * lakh },
      emerging: { min: 30_000, max: 60_000 },
    },
    office: {
      premium: { min: 1.5 * lakh, max: 8 * lakh },
      mid: { min: 60_000, max: 2 * lakh },
      emerging: { min: 30_000, max: 1 * lakh },
    },
    retail: {
      premium: { min: 1 * lakh, max: 5 * lakh },
      mid: { min: 50_000, max: 1.5 * lakh },
      emerging: { min: 25_000, max: 80_000 },
    },
    warehouse: {
      premium: { min: 2 * lakh, max: 6 * lakh },
      mid: { min: 1.5 * lakh, max: 4 * lakh },
      emerging: { min: 1 * lakh, max: 3 * lakh },
    },
  },
}
