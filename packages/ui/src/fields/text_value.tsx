/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { TextField } from '@usebacklit/protocol'
import { Badge, Indicator } from '@usebacklit/design-system'

import type { FieldValueProps } from '../types.ts'

/**
 * Reads a text value from the wire. A plain value is a string, and a record
 * with its own tone is `{ value, tone }`. A value that is not set returns
 * `null` so the component draws nothing.
 */
function readTextValue(value: unknown): { text: string; tone?: string } | null {
  if (typeof value === 'string') {
    return { text: value }
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'value' in value &&
    typeof value.value === 'string'
  ) {
    const tone = 'tone' in value && typeof value.tone === 'string' ? value.tone : undefined
    return tone === undefined ? { text: value.value } : { text: value.value, tone }
  }

  return null
}

/**
 * A text value in a list-style view. `plain` (the default) stays on one line
 * with an ellipsis while keeping the full text in the DOM. `badge` never wraps.
 * `indicator` puts its dot before the text, which also truncates on one line.
 */
export function TextSummary({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'summary' }>>): React.ReactNode {
  const parsed = readTextValue(value)
  if (parsed === null) {
    return null
  }

  const tone = parsed.tone ?? field.tone ?? 'neutral'

  if (field.variant === 'badge') {
    return <Badge tone={tone}>{parsed.text}</Badge>
  }

  if (field.variant === 'indicator') {
    return (
      <Indicator tone={tone}>
        <span className="min-w-0 truncate">{parsed.text}</span>
      </Indicator>
    )
  }

  return <span className="block truncate">{parsed.text}</span>
}

/**
 * A text value on the page of one record. `plain` (the default) wraps and keeps
 * line breaks. `badge` never wraps. `indicator` keeps its dot at the start of
 * the first line while the text wraps and keeps line breaks.
 */
export function TextDetail({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'detail' }>>): React.ReactNode {
  const parsed = readTextValue(value)
  if (parsed === null) {
    return null
  }

  const tone = parsed.tone ?? field.tone ?? 'neutral'

  if (field.variant === 'badge') {
    return <Badge tone={tone}>{parsed.text}</Badge>
  }

  if (field.variant === 'indicator') {
    return (
      <Indicator tone={tone}>
        <span className="min-w-0 whitespace-pre-line">{parsed.text}</span>
      </Indicator>
    )
  }

  return <span className="whitespace-pre-line">{parsed.text}</span>
}
