/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import type { NumberField } from '@usebacklit/protocol'
import { NumberInput as NumberInputControl } from '@usebacklit/design-system'

import { useBacklit } from '../context.ts'
import {
  currencyAffix,
  fieldCurrency,
  MinorUnitScale,
  numberInputFormatOptions,
} from './number_format.ts'
import type { FieldInputProps } from '../types.ts'

/**
 * Edits a number with the input variant of the field. The default variant is
 * `input`. A variant that this component does not know draws as `input`.
 *
 * The form holds a number, or `null` when the person clears the input.
 * `min`, `max`, `step` and `allowOutOfRange` of the field go to the input.
 * With `decimals`, the input rounds the typed value to that count.
 *
 * Money shows the symbol of its currency as a fixed marker, on the side where
 * the locale puts it, and edits with the fraction digits of the currency.
 * With `minorUnits`, the form holds a whole number of the smallest unit, such
 * as `120050` cents, and the input shows the amount, 1200.50. `min` and `max`
 * are in the unit of the value, and `step` is in the unit that the person
 * types. Money with no currency of three letters edits as a plain number, and
 * reports a defect.
 */
export function NumberInput({
  field,
  name,
  disabled = false,
}: FieldInputProps<Extract<NumberField, { role: 'input' }>>): React.ReactElement {
  const { control } = useFormContext()
  const { onDefect } = useBacklit()
  const currency = fieldCurrency(field)
  if (field.format === 'currency' && currency === undefined) {
    onDefect({
      message: `money in field "${field.name}" has no currency code of three letters; editing it as a plain number.`,
    })
  }
  const scale =
    currency !== undefined && field.minorUnits === true ? new MinorUnitScale(currency) : undefined
  const affix = currency === undefined ? {} : currencyAffix(currency)

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field: wiring }) => (
        <NumberInputControl
          inputRef={wiring.ref}
          name={wiring.name}
          value={
            typeof wiring.value === 'number'
              ? (scale?.toAmount(wiring.value) ?? wiring.value)
              : null
          }
          disabled={Boolean(wiring.disabled)}
          format={numberInputFormatOptions(field)}
          min={field.min === undefined ? undefined : (scale?.toAmount(field.min) ?? field.min)}
          max={field.max === undefined ? undefined : (scale?.toAmount(field.max) ?? field.max)}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          prefix={affix.prefix}
          suffix={affix.suffix}
          onBlur={wiring.onBlur}
          onValueChange={(value) =>
            wiring.onChange(value === null ? null : (scale?.toMinorUnits(value) ?? value))
          }
        />
      )}
    />
  )
}
