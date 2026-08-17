/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { FieldBase } from './base.ts'
import type { LinkTargetAddress } from '../targets.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface BooleanDisplayVariants {
  check: 'check'
  badge: 'badge'
  /** Renders the value as a link, read the way a text link is ([[0129]]). */
  link: LinkTargetAddress
}

export type BooleanDisplayVariant = BooleanDisplayVariants[keyof BooleanDisplayVariants]

export interface BooleanInputVariants {
  checkbox: 'checkbox'
  toggle: 'toggle'
}

export type BooleanInputVariant = BooleanInputVariants[keyof BooleanInputVariants]

export type BooleanField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'boolean'> & {
      kind: 'boolean'
    }
>
