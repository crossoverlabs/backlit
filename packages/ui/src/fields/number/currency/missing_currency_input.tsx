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
 * Money with no currency code of three letters. It edits as a plain number,
 * and reports a defect once.
 */
export function MissingCurrencyInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'currency' }>>
): React.ReactElement {
  useDefect(
    `money in field "${props.field.name}" has no currency code of three letters; using a plain number as fallback.`
  )

  return <PlainNumberInput {...props} />
}
