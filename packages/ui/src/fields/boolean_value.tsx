/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type {
  BooleanDetailVariant,
  BooleanField,
  BooleanSummaryVariant,
} from '@usebacklit/protocol'
import { Badge, CheckMark } from '@usebacklit/design-system'

import type { FieldValueProps } from '../types.ts'

/**
 * Draws a true or false value in one variant. A value that is not set draws
 * nothing, as for every other kind. A variant that an app adds, and that this
 * component does not know, draws as `check`, the default. The wire value is read with `Boolean`,
 * because a value of type unknown that is not null reads to the compiler as
 * always true, which hides the false the field exists to show.
 */
function renderBoolean(
  value: unknown,
  variant: BooleanSummaryVariant | BooleanDetailVariant | undefined
): React.ReactNode {
  if (value === null || value === undefined) {
    return null
  }

  const checked = Boolean(value)

  if (variant === 'badge') {
    return checked ? <Badge tone="success">Yes</Badge> : <Badge variant="secondary">No</Badge>
  }

  return <CheckMark checked={checked} />
}

/** A boolean value in a list-style view. The default variant is `check`. */
export function BooleanSummary({
  field,
  value,
}: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>): React.ReactNode {
  return renderBoolean(value, field.variant)
}

/** A boolean value on the page of one record. The default variant is `check`. */
export function BooleanDetail({
  field,
  value,
}: FieldValueProps<Extract<BooleanField, { role: 'detail' }>>): React.ReactNode {
  return renderBoolean(value, field.variant)
}
