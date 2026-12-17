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

import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import type { Currency } from './currency.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Place the currency symbol according to the locale, beside any prefix or
 * suffix. Use the currency’s default precision unless `decimals` overrides it.
 * With `minorUnits`, store the amount as an integer in the smallest unit.
 */
export function KnownCurrencyInput({
  currency,
  ...props
}: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>> & {
  currency: Currency
}): React.ReactElement {
  const { field } = props

  return (
    <NumberControl
      {...props}
      format={new FractionDigits(field.decimals).toFormat(
        new FractionDigits(currency.fractionDigits()).toFormat()
      )}
      scale={currency.scale(field.minorUnits)}
      {...Affixes.fromField(field).wrapMarkers(currency.marker())}
    />
  )
}
