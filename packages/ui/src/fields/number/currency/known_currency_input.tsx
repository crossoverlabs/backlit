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
 * Edits an amount of money in a known currency. It shows the symbol of its
 * currency as a fixed marker, on the side where the locale puts it, and
 * edits with the fraction digits of the currency: a typed 1.234 USD gives
 * 1.23. With `minorUnits`, the form holds a whole number of the smallest
 * unit. The free text of the field joins the symbol on its own side:
 * "approx. $", and "€ / Monat" in de-DE.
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
      {...Affixes.fromField(field).around(currency.marker())}
    />
  )
}
