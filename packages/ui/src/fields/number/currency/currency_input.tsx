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
import { Affixes } from '../affixes.ts'
import { NumberControl } from '../number_control.tsx'
import { PlainNumberInput } from '../plain/plain_number_input.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import { Currency } from './currency.ts'
import { MinorUnitScale } from './minor_unit_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits an amount of money. It shows the symbol of its currency as a fixed
 * marker, on the side where the locale puts it, and edits with the fraction
 * digits of the currency: a typed 1.234 USD gives 1.23. With `minorUnits`,
 * the form holds a whole number of the smallest unit. Money with no currency
 * code of three letters edits as a plain number, and reports a defect once.
 * The free text of the field joins the symbol on its own side: "approx. $",
 * and "€ / Monat" in de-DE.
 */
export function CurrencyInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>>
): React.ReactElement {
  const { onDefect } = useBacklit()
  const { field } = props
  const currency = Currency.fromField(field)
  const isMissingCurrency = currency === undefined

  useEffect(() => {
    if (isMissingCurrency) {
      onDefect({
        message: `money in field "${field.name}" has no currency code of three letters; editing it as a plain number.`,
      })
    }
  }, [isMissingCurrency, field.name, onDefect])

  if (currency === undefined) {
    return <PlainNumberInput {...props} />
  }

  const digits = field.decimals ?? currency.fractionDigits()
  const scale = field.minorUnits === true ? new MinorUnitScale(currency) : new SameUnitScale()

  return (
    <NumberControl
      {...props}
      format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
      scale={scale}
      {...Affixes.fromField(field).around(currency.marker())}
    />
  )
}
