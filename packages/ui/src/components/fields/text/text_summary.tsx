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
import { Badge, Indicator, TextValue } from '@usebacklit/design-system'

import type { FieldValueProps } from '../../../types.ts'

/** Show text in a list, truncating to one line by default. Renders nothing for non-strings. */
export function TextSummary({
  field,
  value,
}: FieldValueProps<Extract<TextField, { role: 'summary' }>>): React.ReactNode {
  if (typeof value !== 'string') {
    return null
  }

  switch (field.variant) {
    case 'badge':
      return <Badge tone={field.tone}>{value}</Badge>
    case 'indicator':
      return (
        <Indicator tone={field.tone}>
          <TextValue lines="line">{value}</TextValue>
        </Indicator>
      )
    default:
      return <TextValue lines="line">{value}</TextValue>
  }
}
