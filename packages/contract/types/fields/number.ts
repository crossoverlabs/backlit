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

/**
 * A currency display. `currency` is the ISO 4217 code when it is one
 * value for every record; when the property is absent, the code differs
 * per record and each value carries its own beside the amount ([[0132]]).
 */
export type CurrencyDisplayVariant = {
  kind: 'currency'
  currency?: string
}

/**
 * The data half of a currency display whose variant carries no code: the
 * amount with its own code beside it ([[0132]]). When the variant
 * carries the code, values are plain numbers instead.
 */
export type CurrencyDisplayVariantValue = {
  value: number
  currency: string
}

export interface NumberDisplayVariants {
  integer: 'integer'
  decimal: 'decimal'
  currency: CurrencyDisplayVariant
  percent: 'percent'
  /** Renders the number as a link, read the way a text link is ([[0129]]). */
  link: LinkTargetAddress
}

export type NumberDisplayVariant = NumberDisplayVariants[keyof NumberDisplayVariants]

export type NumberField = Prettify<
  FieldBase &
    GetFieldRoleOptionsFor<'number'> & {
      kind: 'number'
      step?: number
    }
>
