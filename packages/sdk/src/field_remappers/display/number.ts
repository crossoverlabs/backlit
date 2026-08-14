/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CurrencyDisplayVariant } from '@backlit/contract'

import type { FieldRemapper, ReportDefect } from '../../types.ts'

/** Whether a number variant selects the built-in currency display. */
function isCurrencyVariant(value: unknown): value is CurrencyDisplayVariant {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    (value as CurrencyDisplayVariant).kind === 'currency'
  )
}

/** Resolves and validates the ISO 4217 code declared by a currency variant. */
function remapCurrency(
  variant: CurrencyDisplayVariant,
  record: Record<string, unknown>,
  report: ReportDefect
): string | undefined {
  let currency: unknown

  if (variant.currencyKey !== undefined) {
    if (!Object.hasOwn(record, variant.currencyKey)) {
      return report(`currency field "${variant.currencyKey}" is missing from the record`)
    }
    currency = record[variant.currencyKey]
  } else {
    currency = variant.currency
  }

  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) {
    return report('expected an ISO 4217 currency code with three uppercase letters')
  }

  return currency
}

export const remapDisplayNumber: FieldRemapper<'display', 'number'> = (
  value,
  field,
  record,
  _parent,
  report
) => {
  if (!Object.hasOwn(record, field.name)) {
    return report('the field is missing from the record')
  }

  if (value === null || value === undefined) {
    return null
  }

  let number: number
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return report('expected a finite number')
    }
    number = value
  } else if (typeof value === 'bigint') {
    const widened = Number(value)
    if (!Number.isSafeInteger(widened)) {
      return report('bigint is outside the safe integer range')
    }
    number = widened
  } else if (typeof value === 'string') {
    const trimmed = value.trim()

    if (trimmed === '') {
      return report('expected a number, got an empty string')
    }

    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      return report(`expected a number, got ${JSON.stringify(value)}`)
    }
    number = parsed
  } else {
    return report(`expected a number, got ${typeof value}`)
  }

  if (!isCurrencyVariant(field.displayVariant)) {
    return number
  }

  const currency = remapCurrency(field.displayVariant, record, report)
  return currency === undefined ? undefined : { value: number, currency }
}
