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
import { UnsupportedFileSizeUnitInput } from './unsupported_file_size_unit_input.tsx'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Use the configured input unit or default to megabytes. Report unsupported
 * units and fall back to megabytes.
 */
export function FileSizeInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>>
): React.ReactElement {
  const unit = FileSizeInputUnit.fromField(props.field)

  if (unit === undefined) {
    return <UnsupportedFileSizeUnitInput {...props} />
  }
  return <KnownFileSizeInput {...props} unit={unit} />
}
