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
import type { LinkTargetAddress, LookupTarget } from '../targets.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface TextDisplayVariants {
  email: 'email'
  url: 'url'
  phone: 'phone'
  /**
   * Renders the text as a link. The node nests the target's address; the
   * values carry the per-record half and reference the hosting block's
   * `targets` registry ([[0129]]). A record whose value carries no
   * target draws as plain text.
   */
  link: LinkTargetAddress
}

export type TextDisplayVariant = TextDisplayVariants[keyof TextDisplayVariants]

export interface TextInputVariants {
  input: 'input'
  textarea: 'textarea'
  lookup: LookupTarget
}

export type TextInputVariant = TextInputVariants[keyof TextInputVariants]

export type TextField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'text'> & {
      kind: 'text'
    }
>
