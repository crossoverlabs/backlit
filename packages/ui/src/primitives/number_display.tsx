/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@backlit/contract'

import type { FieldPrimitiveProps } from '../types.ts'

const CURRENCY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const PERCENT = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const INTEGER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const DECIMAL = new Intl.NumberFormat('en-US')

/**
 * Renders a `number` wire value by its display variant: currency, percent (a fraction, so
 * `0.12` is "12%"), integer, or a grouped decimal. It renders with tabular
 * figures so a column of numbers aligns digit-for-digit, and sets a monospace
 * face for currency so amounts line up as money.
 */
export function NumberDisplay({ field, value }: FieldPrimitiveProps<NumberField>): React.ReactNode {
  if (value === null || value === undefined || value === '') {
    return ''
  }

  const amount = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(amount)) {
    return ''
  }

  const formatter =
    field.displayVariant === 'currency'
      ? CURRENCY
      : field.displayVariant === 'percent'
        ? PERCENT
        : field.displayVariant === 'integer'
          ? INTEGER
          : DECIMAL

  const className = field.displayVariant === 'currency' ? 'font-mono tabular-nums' : 'tabular-nums'

  return <span className={className}>{formatter.format(amount)}</span>
}
