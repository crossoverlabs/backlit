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

import { FileSizeInputUnit } from './file_size_input_unit.ts'
import { KnownFileSizeInput } from './known_file_size_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Report an unsupported input unit such as bytes and use megabytes for editing.
 */
export function UnsupportedFileSizeUnitInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>>
): React.ReactElement {
  const { field } = props

  useReportDefect(
    `field "${field.name}" does not support the input unit ${JSON.stringify(field.inputUnit)}. Using megabytes.`
  )

  return <KnownFileSizeInput {...props} unit={FileSizeInputUnit.fallback(field)} />
}
