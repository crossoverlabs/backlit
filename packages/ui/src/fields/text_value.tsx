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
 * A text value in a list-style view. The tone of a record reaches it on
 * `field.tone`, because `FieldValue` resolves the field first. A value that
 * is not set draws nothing. `plain` (the default) stays on one line
 * with an ellipsis while keeping the full text in the DOM. `badge` never wraps.
 * `indicator` puts its dot before the text, which also truncates on one line.
 */
export function TextSummary({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'summary' }>>): React.ReactNode {
  if (typeof value !== 'string') {
    return null
  }

  const tone = field.tone ?? 'neutral'

  if (field.variant === 'badge') {
    return <Badge tone={tone}>{value}</Badge>
  }

  if (field.variant === 'indicator') {
    return (
      <Indicator tone={tone}>
        <span className="min-w-0 truncate">{value}</span>
      </Indicator>
    )
  }

  return <span className="block truncate">{value}</span>
}

/**
 * A text value on the page of one record. The tone of a record reaches it on
 * `field.tone`, because `FieldValue` resolves the field first. A value that
 * is not set draws nothing. `plain` (the default) wraps and keeps
 * line breaks. `badge` never wraps. `indicator` keeps its dot at the start of
 * the first line while the text wraps and keeps line breaks.
 */
export function TextDetail({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'detail' }>>): React.ReactNode {
  if (typeof value !== 'string') {
    return null
  }

  const tone = field.tone ?? 'neutral'

  if (field.variant === 'badge') {
    return <Badge tone={tone}>{value}</Badge>
  }

  if (field.variant === 'indicator') {
    return (
      <Indicator tone={tone}>
        <span className="min-w-0 whitespace-pre-line">{value}</span>
      </Indicator>
    )
  }

  return <span className="whitespace-pre-line">{value}</span>
}
