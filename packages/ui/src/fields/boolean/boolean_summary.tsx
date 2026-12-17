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
 * Show a boolean in a list. Use a check mark for the default and unknown
 * variants. Render nothing for missing values.
 */
export function BooleanSummary({
  field,
  value,
}: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>): React.ReactNode {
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
