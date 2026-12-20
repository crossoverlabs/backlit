/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'
import { CompactNumberValue, CopyChip, DurationValue, NumberValue } from '@usebacklit/design-system'
import { useReportDefect } from '@usebacklit/ui-core'

import { NumberFormatter } from '../../../formatters/number_formatter.ts'

/**
 * Render a formatted number, duration, or identifier chip using `NumberFormatter`.
 * Reports any format validation defect once and falls back to a dash.
 */
export function NumberFormatValue({
  field,
  value,
  compact = false,
  prefix,
  suffix,
  showTone = true,
}: {
  field: NumberField
  value: unknown
  compact?: boolean
  prefix?: string | undefined
  suffix?: string | undefined
  showTone?: boolean
}): React.ReactNode {
  const formatted = new NumberFormatter(field).formatValue(value)
  const { tone }: NumberPlainOptions = field
  const displayTone = showTone ? tone : undefined

  useReportDefect(formatted.kind === 'empty' ? formatted.defect : undefined)

  if (formatted.kind === 'identifier') {
    return <CopyChip value={formatted.value} prefix={prefix} />
  }

  if (formatted.kind === 'duration') {
    if (formatted.parts === null) {
      return <DurationValue value={null} />
    }
    return (
      <DurationValue
        value={formatted.parts}
        format={formatted.format}
        tone={displayTone}
        prefix={prefix}
        suffix={suffix}
      />
    )
  }

  const Display =
    compact && formatted.kind === 'number' && formatted.allowCompact
      ? CompactNumberValue
      : NumberValue

  if (formatted.kind === 'empty') {
    return <Display value={null} />
  }

  return (
    <Display
      value={formatted.value}
      format={formatted.format}
      tone={displayTone}
      prefix={prefix}
      suffix={suffix}
    />
  )
}
