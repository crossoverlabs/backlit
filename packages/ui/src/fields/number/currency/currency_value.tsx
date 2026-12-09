/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect } from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { useBacklit } from '../../../context.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { SameUnitScale } from '../same_unit_scale.ts'
import { Currency } from './currency.ts'
import { MinorUnitScale } from './minor_unit_scale.ts'
import type { NumberText } from '../number_text.ts'
import type { FieldValueProps } from '../../../types.ts'

/**
 * An amount of money. It shows the symbol of the locale, and the fraction
 * digits of the currency: 1200 USD shows as "$1,200.00", and 15800 JPY as
 * "¥15,800". With `minorUnits`, the value is in the smallest unit, and it
 * shows the amount: 120050 USD shows as "$1,200.50". An amount with no
 * currency code of three letters draws as "—", and reports a defect once.
 */
export function CurrencyValue({
  field,
  value,
  text: Text,
  prefix,
  suffix,
}: FieldValueProps<Extract<NumberField, { format: 'currency' }>> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  const { onDefect } = useBacklit()
  const currency = Currency.fromField(field)
  const amount = typeof value === 'number' ? value : null
  const isMissingCurrency = amount !== null && currency === undefined

  useEffect(() => {
    if (isMissingCurrency) {
      onDefect({
        message: `money in field "${field.name}" has no currency code of three letters; showing "—".`,
      })
    }
  }, [isMissingCurrency, field.name, onDefect])

  if (amount === null || currency === undefined) {
    return <Text value={null} />
  }

  const scale = field.minorUnits === true ? new MinorUnitScale(currency) : new SameUnitScale()

  return (
    <Text
      value={scale.toShown(amount)}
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
