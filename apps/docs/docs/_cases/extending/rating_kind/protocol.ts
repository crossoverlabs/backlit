import type { FieldBase, GetFieldRoleAndVariantFor } from '@usebacklit/protocol'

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

export type RatingField = FieldBase & {
  kind: 'rating'
  /** The highest rating. The default is 5. */
  max?: number
} & GetFieldRoleAndVariantFor<'rating'>

declare module '@usebacklit/protocol' {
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
