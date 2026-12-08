/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'
import { CopyChip, NumberValue } from '@usebacklit/design-system'

import { useBacklit } from '../context.ts'
import { numberFormatOptions, numberToShow } from './number_format.ts'
import type { FieldValueProps } from '../types.ts'

/**
 * A number value in a list-style view. `plain` is the default. A variant that
 * this component does not know draws as `plain`. A value that is not a
 * number draws as "—". An `identifier` draws as a chip that copies the value.
 * Money with no currency draws as "—".
 */
export function NumberSummary({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'summary' }>>): React.ReactNode {
  return <ShownNumber field={field} value={value} />
}

/**
 * A number value on the page of one record. `plain` is the default. A variant
 * that this component does not know draws as `plain`. A value that is not a
 * number draws as "—". An `identifier` draws as a chip that copies the value.
 * Money with no currency draws as "—".
 */
export function NumberDetail({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'detail' }>>): React.ReactNode {
  return <ShownNumber field={field} value={value} />
}

/**
 * Draws a number in a role that shows the value. An `identifier` with a
 * value draws as a chip that shows and copies the raw value, such as
 * "104213". Each other number draws as text in the format of the field.
 */
function ShownNumber({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  const { onDefect } = useBacklit()
  if (field.format === 'identifier' && typeof value === 'number') {
    return <CopyChip value={String(value)} />
  }

  return (
    <NumberValue value={numberToShow(field, value, onDefect)} format={numberFormatOptions(field)} />
  )
}
