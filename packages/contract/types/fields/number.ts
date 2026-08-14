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

export interface NumberDisplayVariants {
  integer: 'integer'
  decimal: 'decimal'
  currency: 'currency'
  percent: 'percent'
}

export type NumberDisplayVariant = NumberDisplayVariants[keyof NumberDisplayVariants]

export type NumberField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'number'> & {
      kind: 'number'
      step?: number
    }
>
