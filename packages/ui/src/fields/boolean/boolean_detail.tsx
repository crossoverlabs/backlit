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

import { BooleanBadge } from './boolean_badge.tsx'
import { BooleanCheck } from './boolean_check.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * Show a boolean on a record’s detail page. Use a check mark for the default and
 * unknown variants. Render nothing for missing values.
 */
export function BooleanDetail({
  field,
  value,
}: FieldValueProps<Extract<BooleanField, { role: 'detail' }>>): React.ReactNode {
  if (value === null || value === undefined) {
    return null
  }

  switch (field.variant) {
    case 'badge':
      return <BooleanBadge checked={Boolean(value)} />
    default:
      return <BooleanCheck checked={Boolean(value)} />
  }
}
