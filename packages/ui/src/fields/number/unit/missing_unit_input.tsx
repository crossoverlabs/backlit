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
import { useDefect } from '@usebacklit/ui-core'

import { PlainNumberInput } from '../plain/plain_number_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * A measurement with no unit of `Intl.NumberFormat`. It edits as a plain
 * number, and reports a defect once.
 */
export function MissingUnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'unit' }>>
): React.ReactElement {
  useDefect(
    `a measurement in field "${props.field.name}" has no unit of Intl.NumberFormat; using a plain number as fallback.`
  )

  return <PlainNumberInput {...props} />
}
