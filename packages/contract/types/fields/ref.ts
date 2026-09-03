/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { Field } from './main.ts'
import type { Cardinality, FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'
import type { OptionsInputVariant, SearchInputVariant } from './lookup_variants.ts'

/**
 * A ref edits through a lookup, searched or listed ([[0099]], [[0154]]).
 */
export interface RefInputVariants {
  search: SearchInputVariant
  options: OptionsInputVariant
}

export type RefInputVariant = RefInputVariants[keyof RefInputVariants]

/**
 * A value that denotes one related record. The direction is part of the
 * field declaration. The relationship displays through fields of the
 * target resource: `display` nests the field it reads the related record
 * through — one field, or a group of them — and that field renders by
 * its own kind, with an optional link included. The values arrive resolved, so
 * no key crosses the wire.
 */
export type RefField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'ref'> & {
      kind: 'ref'
      display: Field
      cardinality?: Cardinality
    }
>
