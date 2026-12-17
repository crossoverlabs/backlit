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

import { TextBadge } from './text_badge.tsx'
import { TextIndicatorLine } from './text_indicator_line.tsx'
import { TextLine } from './text_line.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * A text value in a list-style view. `plain` is the default, and a variant
 * that this component does not know draws as `plain`. The tone of a record
 * reaches it on `field.tone`, because `FieldValue` resolves the field first.
 * A value that is not set draws nothing.
 */
export function TextSummary({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'summary' }>>): React.ReactNode {
  if (typeof value !== 'string') {
    return null
  }

  switch (field.variant) {
    case 'badge':
      return <TextBadge text={value} tone={field.tone} />
    case 'indicator':
      return <TextIndicatorLine text={value} tone={field.tone} />
    default:
      return <TextLine text={value} />
  }
}
