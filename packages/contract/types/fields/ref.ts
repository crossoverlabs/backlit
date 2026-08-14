/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { LinkTarget, LookupTarget } from '../targets.ts'
import type { Cardinality, FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface RefDisplayVariants {
  link: LinkTarget
}

export type RefDisplayVariant = RefDisplayVariants[keyof RefDisplayVariants]

export interface RefInputVariants {
  lookup: LookupTarget
}

export type RefInputVariant = RefInputVariants[keyof RefInputVariants]

/**
 * A value that denotes one related record. The direction and display key are
 * part of the field declaration. The active role and its optional variant
 * decide how the related record is prepared and rendered.
 */
export type RefField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'ref'> & {
      kind: 'ref'
      /** The key on the related record holding the text to display. */
      displayKey: string
      cardinality?: Cardinality
    }
>
