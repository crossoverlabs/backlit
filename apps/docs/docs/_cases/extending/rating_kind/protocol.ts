import type { FieldBase, GetFieldRoleOptionsFor } from '@backlit/protocol'

export interface RatingSummaryVariants {
  stars: 'stars'
  number: 'number'
}

export type RatingSummaryVariant = RatingSummaryVariants[keyof RatingSummaryVariants]

export interface RatingDetailVariants {
  stars: 'stars'
  number: 'number'
}

export type RatingDetailVariant = RatingDetailVariants[keyof RatingDetailVariants]

export type RatingField = FieldBase &
  GetFieldRoleOptionsFor<'rating'> & {
    kind: 'rating'
    /** The highest rating. The default is 5. */
    max?: number
  }

declare module '@backlit/protocol' {
  interface Fields {
    rating: RatingField
  }

  interface SummaryRoleVariants {
    rating: RatingSummaryVariant
  }

  interface DetailRoleVariants {
    rating: RatingDetailVariant
  }
}
