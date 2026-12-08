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
 * A boolean on the page of one record. `check` is the default, and a variant that
 * this component does not know draws as `check`. A value that is not set
 * draws nothing.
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
