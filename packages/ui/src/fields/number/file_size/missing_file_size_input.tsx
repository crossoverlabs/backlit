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

import { FileSizeInputUnit } from './file_size_input_unit.ts'
import { KnownFileSizeInput } from './known_file_size_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * A file size with an input unit that a file size does not edit in, such as
 * `byte`. It edits in `megabyte`, and reports a defect once.
 */
export function MissingFileSizeInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>>
): React.ReactElement {
  const { field } = props

  useDefect(
    `a file size in field "${field.name}" has the input unit ${JSON.stringify(field.inputUnit)}; using megabyte as fallback.`
  )

  return <KnownFileSizeInput {...props} unit={FileSizeInputUnit.fallback(field)} />
}
