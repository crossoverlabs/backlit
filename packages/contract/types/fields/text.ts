/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'

import type { LookupTarget } from '../targets.ts'
import type { FieldBase } from './base.ts'
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface TextDisplayVariants {
  email: 'email'
  url: 'url'
  phone: 'phone'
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
