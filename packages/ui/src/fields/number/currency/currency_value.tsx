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
import { KnownCurrencyValue } from './known_currency_value.tsx'
import { CurrencyValueFallback } from './currency_value_fallback.tsx'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Show a dash for a missing or nonnumeric value. If the amount is numeric
 * but the currency code is missing or invalid, also report a defect.
 */
export function CurrencyValue({
  numberDisplay: NumberDisplay,
  ...props
}: NumberFormatValueProps<Extract<NumberField, { format: 'currency' }>>): React.ReactNode {
  const currency = Currency.fromField(props.field)

  if (typeof props.value !== 'number') {
    return <NumberDisplay value={null} />
  }
  if (currency === undefined) {
    return <CurrencyValueFallback fieldName={props.field.name} numberDisplay={NumberDisplay} />
  }
  return (
    <KnownCurrencyValue
      {...props}
      numberDisplay={NumberDisplay}
      value={props.value}
      currency={currency}
    />
  )
}
