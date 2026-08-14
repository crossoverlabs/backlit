/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../targets.ts'
import type { Cardinality, FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface HasDisplayVariants {
  link: LinkTarget
}

export type HasDisplayVariant = HasDisplayVariants[keyof HasDisplayVariants]

export interface HasInputVariants {
  link: LinkTarget
}

export type HasInputVariant = HasInputVariants[keyof HasInputVariants]

/**
 * A value that denotes the related records pointing back at this one. It is
 * never one input control, but the input role can render it as text or links.
 */
export type HasField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'has'> & {
      kind: 'has'
      /** The key on each related record holding the text to display. */
      displayKey: string
      cardinality?: Cardinality
    }
>
