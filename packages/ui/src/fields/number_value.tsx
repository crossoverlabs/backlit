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
import { CopyChip, NumberValue } from '@usebacklit/design-system'

import { useBacklit } from '../context.ts'
import { decimalsFormat, fieldCurrency, MinorUnitScale } from './number_format.ts'
import type { FieldValueProps } from '../types.ts'

/**
 * A number value in a list-style view. `plain` is the default. A variant that
 * this component does not know draws as `plain`. The component of the format
 * of the field draws the value. A value that is not a number draws as "—".
 */
export function NumberSummary({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'summary' }>>): React.ReactNode {
  return <FormatValue field={field} value={value} />
}

/**
 * A number value on the page of one record. `plain` is the default. A variant
 * that this component does not know draws as `plain`. The component of the
 * format of the field draws the value. A value that is not a number draws as
 * "—".
 */
export function NumberDetail({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'detail' }>>): React.ReactNode {
  return <FormatValue field={field} value={value} />
}

/**
 * Picks the component of the format of the field. A number with no format, or
 * with a format that `ui` does not know, draws as a plain number.
 */
function FormatValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  switch (field.format) {
    case 'integer':
      return <IntegerValue field={field} value={value} />
    case 'identifier':
      return <IdentifierValue field={field} value={value} />
    case 'percent':
      return <PercentValue field={field} value={value} />
    case 'currency':
      return <CurrencyValue field={field} value={value} />
    default:
      return <PlainNumberValue field={field} value={value} />
  }
}

/**
 * A number with no format. With no `decimals`, it shows up to 3 fraction
 * digits.
 */
function PlainNumberValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  return (
    <NumberValue value={typeof value === 'number' ? value : null} format={decimalsFormat(field)} />
  )
}

/**
 * A whole number. It shows no fraction digits, and ignores `decimals`: 3.7
 * shows as "4".
 */
function IntegerValue({ value }: FieldValueProps<NumberField>): React.ReactNode {
  return (
    <NumberValue
      value={typeof value === 'number' ? value : null}
      format={{ maximumFractionDigits: 0 }}
    />
  )
}

/**
 * A number that names a record. It draws as a chip that shows and copies the
 * raw value, such as "104213", with no group separators.
 */
function IdentifierValue({ value }: FieldValueProps<NumberField>): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  return <CopyChip value={String(value)} />
}

/**
 * A share of a whole. It shows the ratio with the sign of the locale: 0.0342
 * shows as "3.4%". With no `decimals`, it shows at most 1 fraction digit.
 */
function PercentValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  return (
    <NumberValue
      value={typeof value === 'number' ? value : null}
      format={{ style: 'percent', ...(decimalsFormat(field) ?? { maximumFractionDigits: 1 }) }}
    />
  )
}

/**
 * An amount of money. It shows the symbol of the locale, and the fraction
 * digits of the currency: 1200 USD shows as "$1,200.00", and 15800 JPY as
 * "¥15,800". With `minorUnits`, the value is in the smallest unit, and it
 * shows the amount: 120050 USD shows as "$1,200.50". Money with no currency
 * code of three letters draws as "—", and reports a defect.
 */
function CurrencyValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  const { onDefect } = useBacklit()

  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  const currency = fieldCurrency(field)
  if (currency === undefined) {
    onDefect({
      message: `money in field "${field.name}" has no currency code of three letters; showing "—".`,
    })
    return <NumberValue value={null} />
  }

  return (
    <NumberValue
      value={field.minorUnits === true ? new MinorUnitScale(currency).toShown(value) : value}
      format={{ style: 'currency', currency, ...decimalsFormat(field) }}
    />
  )
}
