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

import { FileSizeInputUnit } from './file_size_input_unit.ts'
import { KnownFileSizeInput } from './known_file_size_input.tsx'
import { MissingFileSizeInput } from './missing_file_size_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a size in bytes. It chooses by the input unit of the field. A unit
 * that a file size does not edit in edits in `megabyte`, and reports a
 * defect once. Each other size edits in its input unit, `megabyte` by
 * default.
 */
export function FileSizeInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>>
): React.ReactElement {
  const unit = FileSizeInputUnit.fromField(props.field)

  if (unit === undefined) {
    return <MissingFileSizeInput {...props} />
  }
  return <KnownFileSizeInput {...props} unit={unit} />
}
