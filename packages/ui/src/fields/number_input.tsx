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
 * An `identifier` is monospace, and has no step buttons, because going from
 * 104213 to 104214 is another record. The arrow keys do not step it.
 *
 * A percentage edits in percent units, with a fixed "%" after the value: the
 * form holds `0.42`, and the input shows 42. `min` and `max` are ratios, as
 * the value is, and `step` is in percent units.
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
  const affix = currency === undefined ? {} : currencyAffix(currency)
  const scale =
    field.format === 'percent'
      ? new PercentScale(field.decimals)
      : currency !== undefined && field.minorUnits === true
        ? new MinorUnitScale(currency)
        : undefined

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
            typeof wiring.value === 'number' ? (scale?.toShown(wiring.value) ?? wiring.value) : null
          }
          disabled={Boolean(wiring.disabled)}
          format={numberInputFormatOptions(field)}
          min={field.min === undefined ? undefined : (scale?.toLimit(field.min) ?? field.min)}
          max={field.max === undefined ? undefined : (scale?.toLimit(field.max) ?? field.max)}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          steppers={field.format !== 'identifier'}
          monospace={field.format === 'identifier'}
          prefix={affix.prefix}
          suffix={field.format === 'percent' ? '%' : affix.suffix}
          onBlur={wiring.onBlur}
          onValueChange={(value) =>
            wiring.onChange(value === null ? null : (scale?.toValue(value) ?? value))
          }
        />
      )}
    />
  )
}

/**
 * Scales a ratio to percent units for the input, and back. A scale by 100
 * gives float noise, such as 0.29 × 100 = 28.999999999999996, so each
 * direction cuts the result to 15 significant digits, as Base UI 1.9.0 cleans
 * its own steps (`number-field/utils/validate.mjs`). With `decimals`, the
 * shown number rounds to `decimals`, and the ratio to `decimals` + 2.
 */
class PercentScale {
  #decimals: number | undefined

  constructor(decimals: number | undefined) {
    this.#decimals = decimals
  }

  /** The ratio in the form as the number that the input shows: 0.29 is 29. */
  toShown(ratio: number): number {
    return this.#round(ratio * 100, this.#decimals)
  }

  /** The number that the person typed as the ratio for the form: 14.3 is 0.143. */
  toValue(shown: number): number {
    return this.#round(shown / 100, this.#decimals === undefined ? undefined : this.#decimals + 2)
  }

  /** A limit of the field, a ratio, in percent units: `max: 1` is 100. */
  toLimit(ratio: number): number {
    return this.#round(ratio * 100, undefined)
  }

  #round(value: number, digits: number | undefined): number {
    const cut = Number.parseFloat(value.toPrecision(15))
    return digits === undefined ? cut : Number(cut.toFixed(digits))
  }
}
