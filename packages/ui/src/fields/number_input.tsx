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
  currencyFractionDigits,
  decimalsFormat,
  fieldCurrency,
  MinorUnitScale,
} from './number_format.ts'
import type { FieldInputProps } from '../types.ts'

type NumberInputProps = FieldInputProps<Extract<NumberField, { role: 'input' }>>

/**
 * Edits a number with the input variant of the field. The default variant is
 * `input`. A variant that this component does not know draws as `input`.
 *
 * The component of the format of the field draws the input. A number with no
 * format, or with a format that `ui` does not know, edits as a plain number.
 * The form holds a number, or `null` when the person clears the input.
 */
export function NumberInput(props: NumberInputProps): React.ReactElement {
  switch (props.field.format) {
    case 'integer':
      return <IntegerInput {...props} />
    case 'identifier':
      return <IdentifierInput {...props} />
    case 'percent':
      return <PercentInput {...props} />
    case 'currency':
      return <CurrencyInput {...props} />
    default:
      return <PlainNumberInput {...props} />
  }
}

/**
 * A number with no format. With `decimals`, the input rounds the typed value
 * to that count.
 */
function PlainNumberInput(props: NumberInputProps): React.ReactElement {
  return <NumberControl {...props} format={decimalsFormat(props.field) ?? {}} />
}

/**
 * A whole number. The input takes only whole numbers, and ignores `decimals`.
 */
function IntegerInput(props: NumberInputProps): React.ReactElement {
  return <NumberControl {...props} format={{ maximumFractionDigits: 0 }} />
}

/**
 * A number that names a record. It is monospace, with no group separators,
 * and takes only whole numbers. It has no step buttons, because going from
 * 104213 to 104214 is another record. The arrow keys do not step it.
 */
function IdentifierInput(props: NumberInputProps): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={{ useGrouping: false, maximumFractionDigits: 0 }}
      steppers={false}
      monospace
    />
  )
}

/**
 * A share of a whole. It edits in percent units, with a fixed "%" after the
 * value: the form holds `0.42`, and the input shows 42. `min` and `max` are
 * ratios, as the value is, and `step` is in percent units.
 */
function PercentInput(props: NumberInputProps): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={decimalsFormat(props.field) ?? {}}
      scale={new PercentScale(props.field.decimals)}
      suffix="%"
    />
  )
}

/**
 * An amount of money. It shows the symbol of its currency as a fixed marker,
 * on the side where the locale puts it, and edits with the fraction digits of
 * the currency: a typed 1.234 USD gives 1.23. With `minorUnits`, the form
 * holds a whole number of the smallest unit, such as `120050` cents, and the
 * input shows the amount, 1200.50. `min` and `max` are in the unit of the
 * value, and `step` is in the unit that the person types. Money with no
 * currency code of three letters edits as a plain number, and reports a
 * defect.
 */
function CurrencyInput(props: NumberInputProps): React.ReactElement {
  const { onDefect } = useBacklit()
  const { field } = props
  const currency = fieldCurrency(field)

  if (currency === undefined) {
    onDefect({
      message: `money in field "${field.name}" has no currency code of three letters; editing it as a plain number.`,
    })
    return <PlainNumberInput {...props} />
  }

  const digits = field.decimals ?? currencyFractionDigits(currency)

  return (
    <NumberControl
      {...props}
      format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
      scale={field.minorUnits === true ? new MinorUnitScale(currency) : undefined}
      {...currencyAffix(currency)}
    />
  )
}

/**
 * The symbol of a currency in the locale, on the side where the locale puts
 * it: `{ prefix: '$' }` for USD in en-US, and `{ suffix: '€' }` for EUR in
 * de-DE. A code that `Intl` does not know gives the code, such as "USX".
 */
function currencyAffix(currency: string): { prefix: string } | { suffix: string } {
  const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency }).formatToParts(1)
  const symbol = parts.find((part) => part.type === 'currency')?.value ?? currency
  const symbolIndex = parts.findIndex((part) => part.type === 'currency')
  const numberIndex = parts.findIndex((part) => part.type === 'integer')

  return symbolIndex < numberIndex ? { prefix: symbol } : { suffix: symbol }
}

/**
 * Converts the value in the form to the number that the input shows, and
 * back, for a format that edits in another unit than it stores.
 */
interface NumberScale {
  /** The value in the form as the number that the input shows. */
  toShown(value: number): number
  /** The number that the person typed as the value for the form. */
  toValue(shown: number): number
  /** A limit of the field, in the unit of the value, in the unit of the input. */
  toLimit(limit: number): number
}

/**
 * Wires the number input of `design-system` to the form. Each format
 * component gives its `Intl.NumberFormat` options, its scale and its fixed
 * markers. `min`, `max`, `step` and `allowOutOfRange` of the field go to the
 * input. A scale converts the value and the limits, and not `step`.
 */
function NumberControl({
  field,
  name,
  disabled = false,
  format,
  scale,
  steppers,
  monospace,
  prefix,
  suffix,
}: NumberInputProps & {
  format: Intl.NumberFormatOptions
  scale?: NumberScale | undefined
  steppers?: boolean | undefined
  monospace?: boolean | undefined
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactElement {
  const { control } = useFormContext()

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
          format={format}
          min={field.min === undefined ? undefined : (scale?.toLimit(field.min) ?? field.min)}
          max={field.max === undefined ? undefined : (scale?.toLimit(field.max) ?? field.max)}
          step={field.step}
          allowOutOfRange={field.allowOutOfRange}
          steppers={steppers}
          monospace={monospace}
          prefix={prefix}
          suffix={suffix}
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
class PercentScale implements NumberScale {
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
