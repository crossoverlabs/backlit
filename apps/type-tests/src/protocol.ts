/*
 * The declarations that an app merges into `@usebacklit/protocol`: a kind, a
 * role, a variant and a tone.
 */

import type { FieldBase, GetFieldRoleAndVariantFor } from '@usebacklit/protocol'

/** The Summary role variants and the Detail role variants of a rating. */
export interface RatingVariants {
  stars: 'stars'
  number: 'number'
}

export type RatingVariant = RatingVariants[keyof RatingVariants]

/** A rating from 0 to `max`. Its input role has no variants. */
export type RatingField = FieldBase & {
  kind: 'rating'
  /** The highest rating. The default is 5. */
  max?: number
} & GetFieldRoleAndVariantFor<'rating'>

/** The Print role variants of a boolean. */
export interface BooleanPrintVariants {
  yes_no: 'yes_no'
  check: 'check'
}

export type BooleanPrintVariant = BooleanPrintVariants[keyof BooleanPrintVariants]

/** The Print role variants of a number. */
export interface NumberPrintVariants {
  plain: 'plain'
  bar: 'bar'
}

export type NumberPrintVariant = NumberPrintVariants[keyof NumberPrintVariants]

/** The kinds that the print role supports. A text field prints with no variant. */
export interface PrintRoleVariants {
  boolean: BooleanPrintVariant
  text: never
  number: NumberPrintVariant
}

declare module '@usebacklit/protocol' {
  interface Fields {
    rating: RatingField
  }

  interface SummaryRoleVariants {
    rating: RatingVariant
  }

  interface DetailRoleVariants {
    rating: RatingVariant
  }

  interface InputRoleVariants {
    rating: never
  }

  interface FieldRoleRegistry {
    print: PrintRoleVariants
  }

  interface BooleanSummaryVariants {
    dot: 'dot'
  }

  interface Tones {
    brand: 'brand'
  }
}
