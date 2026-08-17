/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'
import type { CurrencyDisplayVariant, NumberField } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'

/** Whether a number variant selects the built-in currency display. */
function isCurrencyVariant(value: unknown): value is CurrencyDisplayVariant {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    (value as CurrencyDisplayVariant).kind === 'currency'
  )
}

/** Whether the wire value contains the amount and its resolved currency code. */
function isCurrencyDisplayValue(value: unknown): value is {
  value: number
  currency: string
} {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !('value' in value) ||
    !('currency' in value)
  ) {
    return false
  }

  return typeof value.value === 'number' && typeof value.currency === 'string'
}

/**
 * Renders a `number` wire value by its display variant: currency, percent (a fraction, so
 * `0.12` is "12%"), integer, or a grouped decimal. It renders with tabular
 * figures so a column of numbers aligns digit-for-digit, and sets a monospace
 * face for currency so amounts line up as money.
 */
export function NumberDisplay({ field, value }: FieldPrimitiveProps<NumberField>): React.ReactNode {
  const { locale } = useBacklit()
  const currencyVariant = isCurrencyVariant(field.displayVariant)
  const currencyValue = currencyVariant && isCurrencyDisplayValue(value) ? value : undefined
  // The code sits on the node when it is one value for every record, and
  // rides each value when it differs per record ([[0132]]).
  const currency =
    currencyValue?.currency ??
    (currencyVariant ? (field.displayVariant as CurrencyDisplayVariant).currency : undefined)
  const formatter = useMemo(() => {
    if (currencyVariant) {
      return currency === undefined
        ? undefined
        : new Intl.NumberFormat(locale, { style: 'currency', currency })
    }

    return field.displayVariant === 'percent'
      ? new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
      : field.displayVariant === 'integer'
        ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
        : new Intl.NumberFormat(locale)
  }, [currency, currencyVariant, field.displayVariant, locale])

  if (value === null || value === undefined || value === '') {
    return ''
  }

  const amount = currencyValue?.value ?? value
  const number = typeof amount === 'number' ? amount : Number(amount)
  if (!Number.isFinite(number) || formatter === undefined) {
    return ''
  }

  const className = currencyVariant ? 'font-mono tabular-nums' : 'tabular-nums'

  return <span className={className}>{formatter.format(number)}</span>
}
