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
import { TextIndicatorParagraph } from './text_indicator_paragraph.tsx'
import { TextParagraph } from './text_paragraph.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * Show text on a record’s detail page. Use the plain variant by default and for
 * unknown variants. `FieldValue` has already applied any record-specific tone to
 * `field.tone`. Render nothing for missing values.
 */
export function TextDetail({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'detail' }>>): React.ReactNode {
  if (typeof value !== 'string') {
    return null
  }

  switch (field.variant) {
    case 'badge':
      return <TextBadge text={value} tone={field.tone} />
    case 'indicator':
      return <TextIndicatorParagraph text={value} tone={field.tone} />
    default:
      return <TextParagraph text={value} />
  }
}
