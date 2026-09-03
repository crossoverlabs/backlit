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
import type { GetFieldRoleOptionsFor } from './roles.ts'

export interface DateDisplayVariants {
  date: 'date'
  datetime: 'datetime'
  time: 'time'
  relative: 'relative'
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
