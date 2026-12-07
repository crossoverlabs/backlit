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
import { NumberValue } from '@usebacklit/design-system'

import { useBacklit } from '../context.ts'
import { numberFormatOptions, numberToShow } from './number_format.ts'
import type { FieldValueProps } from '../types.ts'

/**
 * A number value in a list-style view. `plain` is the default. A variant that
 * this component does not know draws as `plain`. A value that is not a
 * number draws as "—". Money with no currency draws as "—".
 */
export function NumberSummary({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'summary' }>>): React.ReactNode {
  const { onDefect } = useBacklit()
  return (
    <NumberValue value={numberToShow(field, value, onDefect)} format={numberFormatOptions(field)} />
  )
}

/**
 * A number value on the page of one record. `plain` is the default. A variant
 * that this component does not know draws as `plain`. A value that is not a
 * number draws as "—". Money with no currency draws as "—".
 */
export function NumberDetail({
  field,
  value,
}: FieldValueProps<Extract<NumberField, { role: 'detail' }>>): React.ReactNode {
  const { onDefect } = useBacklit()
  return (
    <NumberValue value={numberToShow(field, value, onDefect)} format={numberFormatOptions(field)} />
  )
}
