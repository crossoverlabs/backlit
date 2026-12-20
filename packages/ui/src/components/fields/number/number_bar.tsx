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
import {
  Meter,
  MeterText,
  NumberValue,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@usebacklit/design-system'

import { NumberFormatValue } from './number_format_value.tsx'
import { NumberFormatter } from '../../../formatters/number_formatter.ts'

function BarTooltip({
  value,
  max,
  label,
  tone,
  children,
}: {
  value: number
  max: number
  label: string
  tone: string | undefined
  children: React.ReactNode
}): React.ReactNode {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Meter
            value={value}
            max={max}
            aria-label={label}
            tone={tone}
            tabIndex={0}
            className="w-32 shrink-0"
          />
        }
      />
      <TooltipContent>{children}</TooltipContent>
    </Tooltip>
  )
}

/** Format `current / max` with prefix before current, suffix after max, and no text tone. */
function NumberBarCount({ field, value }: { field: NumberField; value: number }): React.ReactNode {
  const { prefix, suffix }: NumberPlainOptions = field

  return (
    <>
      <NumberFormatValue field={field} value={value} prefix={prefix} showTone={false} />
      {' /'} <NumberFormatValue field={field} value={field.max} suffix={suffix} showTone={false} />
    </>
  )
}

/**
 * Show a number as a bar. In `summary` mode, places the percentage (and count
 * for non-percent formats) in a tooltip; in `detail` mode, shows them beside
 * the bar. Shows a dash for nonnumeric values.
 */
export function NumberBar({
  field,
  value,
  mode,
}: {
  field: NumberField
  value: unknown
  mode: 'summary' | 'detail'
}): React.ReactNode {
  if (typeof value !== 'number') {
    return <NumberValue value={null} />
  }

  const { tone }: NumberPlainOptions = field
  const max = field.max ?? 0
  const percentage = new NumberFormatter(field).formatSharePercentage(value)
  const isPercent = field.format === 'percent'

  if (mode === 'detail') {
    return (
      <span className="inline-flex items-center gap-3">
        <Meter
          value={value}
          max={max}
          aria-label={field.label}
          tone={tone}
          className="w-40 shrink-0"
        />
        <MeterText
          percentage={percentage}
          count={isPercent ? undefined : <NumberBarCount field={field} value={value} />}
        />
      </span>
    )
  }

  if (isPercent) {
    if (percentage === undefined) {
      return (
        <Meter
          value={value}
          max={max}
          aria-label={field.label}
          tone={tone}
          className="w-32 shrink-0"
        />
      )
    }
    return (
      <BarTooltip value={value} max={max} label={field.label} tone={tone}>
        {percentage}
      </BarTooltip>
    )
  }

  return (
    <BarTooltip value={value} max={max} label={field.label} tone={tone}>
      {percentage !== undefined && `${percentage} · `}
      <NumberBarCount field={field} value={value} />
    </BarTooltip>
  )
}
