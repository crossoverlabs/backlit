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

import { FractionDigits } from '../fraction_digits.ts'
import type { Currency } from './currency.ts'
import type { NumberFormatValueProps } from '../number_display_component.ts'

/**
 * Use the locale’s currency symbol. The field’s `decimals` option overrides
 * the currency’s default precision. With `minorUnits`, convert the stored
 * amount first. For example, the input 120050 cents displays as "$1,200.50"
 * in en-US.
 */
export function KnownCurrencyValue({
  field,
  value,
  currency,
  numberDisplay: NumberDisplay,
  prefix,
  suffix,
}: Omit<NumberFormatValueProps<Extract<NumberField, { format: 'currency' }>>, 'value'> & {
  value: number
  currency: Currency
}): React.ReactNode {
  return (
    <NumberDisplay
      value={currency.scale(field.minorUnits).toDisplayValue(value)}
      format={{
        style: 'currency',
        currency: currency.code,
        ...new FractionDigits(field.decimals).toFormat(),
      }}
      tone={field.tone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
