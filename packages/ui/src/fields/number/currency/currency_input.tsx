/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { Currency } from './currency.ts'
import { KnownCurrencyInput } from './known_currency_input.tsx'
import { MissingCurrencyInput } from './missing_currency_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits an amount of money. It chooses by the currency of the field. Money
 * with no currency code of three letters edits as a plain number, and
 * reports a defect once. Each other amount edits with the symbol of its
 * currency as a fixed marker.
 */
export function CurrencyInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>>
): React.ReactElement {
  const currency = Currency.fromField(props.field)

  if (currency === undefined) {
    return <MissingCurrencyInput {...props} />
  }
  return <KnownCurrencyInput {...props} currency={currency} />
}
