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
import { useReportDefect } from '@usebacklit/ui-core'

import { PlainNumberInput } from '../plain/plain_number_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Report the missing or invalid currency code and let the user edit the
 * amount as a plain number.
 */
export function CurrencyInputFallback(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>>
): React.ReactElement {
  useReportDefect(
    `field "${props.field.name}" requires a three-letter currency code. Using the plain number format.`
  )
  const { format: _format, ...plainField } = props.field

  return <PlainNumberInput {...props} field={plainField} />
}
