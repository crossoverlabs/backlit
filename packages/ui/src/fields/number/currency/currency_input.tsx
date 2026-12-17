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
import { CurrencyInputFallback } from './currency_input_fallback.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Choose a currency input when the field has a three-letter currency code.
 * Otherwise, report a defect and fall back to the plain number format.
 */
export function CurrencyInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>>
): React.ReactElement {
  const currency = Currency.fromField(props.field)

  if (currency === undefined) {
    return <CurrencyInputFallback {...props} />
  }
  return <KnownCurrencyInput {...props} currency={currency} />
}
