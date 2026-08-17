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

export interface DateDisplayVariants {
  date: 'date'
  datetime: 'datetime'
  time: 'time'
  relative: 'relative'
  /** Renders the date as a link, read the way a text link is ([[0129]]). */
  link: LinkTargetAddress
}

export type DateDisplayVariant = DateDisplayVariants[keyof DateDisplayVariants]

export interface DateInputVariants {
  picker: 'picker'
  input: 'input'
}

export type DateInputVariant = DateInputVariants[keyof DateInputVariants]

export type DateField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'date'> & {
      kind: 'date'
    }
>
