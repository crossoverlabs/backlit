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
import type { NumberField } from '@backlit/contract'
import { CopyButton } from '@backlit/shadcn-design-system'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveProps } from '../types.ts'
import { isCurrencyFormatValue, isProgressFormatValue, numberOf } from '../utils.ts'

/** The number a value holds, or nothing when it holds no finite number. */
function finiteNumberOf(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined
  }

  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) ? number : undefined
}

/**
 * The Intl options a field's format, variant, and decimals resolve to
 * ([[0166]], [[0167]]). The format sets the style and its default fraction
 * digits: none for an integer or a progress count, at most one for a
 * percent, and for a currency the locale's, with a zero fraction stripped.
 * `decimals` pins the fraction and replaces every default. The compact
 * variant adds compact notation with at most one decimal unless `decimals`
 * says otherwise.
 */
export function formatOptionsOf(
  field: NumberField,
  currency: string | undefined
): Intl.NumberFormatOptions {
  const options: Intl.NumberFormatOptions = {}

  switch (field.format) {
    case 'currency':
      if (currency !== undefined) {
        options.style = 'currency'
        options.currency = currency
        options.trailingZeroDisplay = 'stripIfInteger'
      }
      break
    case 'percent':
      options.style = 'percent'
      options.maximumFractionDigits = 1
      break
    case 'integer':
    case 'progress':
      options.maximumFractionDigits = 0
      break
    case 'identifier':
      // The digits as they are ([[0199]]): `1,042` is not the key.
      options.maximumFractionDigits = 0
      options.useGrouping = false
      break
    default:
      break
  }

  if (field.displayVariant === 'compact') {
    options.notation = 'compact'
    options.maximumFractionDigits = 1
  }

  const decimals = 'decimals' in field ? field.decimals : undefined
  if (decimals !== undefined) {
    options.minimumFractionDigits = decimals
    options.maximumFractionDigits = decimals
    delete options.trailingZeroDisplay
  }

  return options
}

/**
 * A count against its total ([[0166]]): a bar whose fill is the count's
 * share, one neutral tint as the bar list uses, and beside it the two counts
 * and the share. A count above the total fills the bar and shows the numbers
 * as they are.
 */
function ProgressDisplay({
  value,
  max,
  count,
  locale,
}: {
  value: number
  max: number
  count: Intl.NumberFormat
  locale: string | undefined
}): React.ReactElement {
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }),
    [locale]
  )
  const share = max > 0 ? Math.min(value / max, 1) : 0

  return (
    <span className="inline-flex items-center gap-2 font-mono tabular-nums" data-slot="progress">
      <span
        aria-valuemax={max}
        aria-valuemin={0}
        aria-valuenow={value}
        className="relative h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-info/40 dark:bg-info/50"
          style={{ width: `${share * 100}%` }}
        />
      </span>
      <span>
        {count.format(value)} of {count.format(max)} · {percent.format(max > 0 ? value / max : 0)}
      </span>
    </span>
  )
}

/**
 * Renders a number by its format ([[0166]]), its display variant, and its
 * decimals ([[0167]]). An option the format takes, the currency code or the
 * progress total, is read from the node first and from the value when the
 * node has none ([[0132]]). A progress with no total anywhere draws the
 * count alone.
 */
export function NumberDisplay({ field, value }: FieldPrimitiveProps<NumberField>): React.ReactNode {
  const { locale } = useBacklit()
  const format = field.format
  const currency =
    format === 'currency'
      ? (field.currency ?? (isCurrencyFormatValue(value) ? value.currency : undefined))
      : undefined
  const max =
    format === 'progress'
      ? (field.max ?? (isProgressFormatValue(value) ? value.max : undefined))
      : undefined

  const formatter = useMemo(
    () =>
      format === 'currency' && currency === undefined
        ? undefined
        : new Intl.NumberFormat(locale, formatOptionsOf(field, currency)),
    [currency, field, format, locale]
  )

  const number = finiteNumberOf(numberOf(value))
  if (number === undefined || formatter === undefined) {
    return ''
  }

  if (format === 'progress' && max !== undefined) {
    return <ProgressDisplay value={number} max={max} count={formatter} locale={locale} />
  }

  // An identifier gets a copy control after it, and the control writes the
  // digits, not the drawn text ([[0199]]).
  if (format === 'identifier') {
    return (
      <span
        className="inline-flex items-center gap-1 font-mono tabular-nums"
        data-slot="identifier"
      >
        {formatter.format(number)}
        <CopyButton value={String(number)} />
      </span>
    )
  }

  // Every number draws in the mono font, so that the figures of a column, of a
  // stat, and of a chart have one look.
  return <span className="font-mono tabular-nums">{formatter.format(number)}</span>
}
