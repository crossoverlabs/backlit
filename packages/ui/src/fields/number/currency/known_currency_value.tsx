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
import type { NumberFormatValueProps } from '../number_text.ts'

/**
 * An amount of money in a known currency. It shows the symbol of the locale,
 * and the fraction digits of the currency: 1200 USD shows as "$1,200.00",
 * and 15800 JPY as "¥15,800". With `minorUnits`, the value is in the
 * smallest unit, and it shows the amount: 120050 USD shows as "$1,200.50".
 */
export function KnownCurrencyValue({
  field,
  value,
  currency,
  text: Text,
  prefix,
  suffix,
}: Omit<NumberFormatValueProps<Extract<NumberField, { format: 'currency' }>>, 'value'> & {
  value: number
  currency: Currency
}): React.ReactNode {
  return (
    <Text
      value={currency.scale(field.minorUnits).toShown(value)}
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
