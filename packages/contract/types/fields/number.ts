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

/** A currency display with one fixed ISO 4217 code or a code read from the record. */
export type CurrencyDisplayVariant =
  | {
      kind: 'currency'
      currency: string
      currencyKey?: never
    }
  | {
      kind: 'currency'
      currency?: never
      currencyKey: string
    }

export interface NumberDisplayVariants {
  integer: 'integer'
  decimal: 'decimal'
  currency: CurrencyDisplayVariant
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
