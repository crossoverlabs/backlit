/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { BooleanField } from '@usebacklit/protocol'
import { Badge, CheckMark } from '@usebacklit/design-system'

import type { FieldValueProps } from '../../../types.ts'

/** Show a boolean on a detail page. Defaults to a check mark; renders nothing for nullish values. */
export function BooleanDetail({
  field,
  value,
}: FieldValueProps<Extract<BooleanField, { role: 'detail' }>>): React.ReactNode {
  if (value === null || value === undefined) {
    return null
  }

  const isChecked = Boolean(value)
  if (field.variant === 'badge') {
    return isChecked ? <Badge tone="success">Yes</Badge> : <Badge tone="neutral">No</Badge>
  }
  return <CheckMark checked={isChecked} />
}
