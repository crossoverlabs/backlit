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

import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import type { FileSizeInputUnit } from './file_size_input_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Show a fixed unit label beside the input. For example, 25,000,000 bytes
 * appears as 25 MB in decimal mode. The limits use bytes and the step uses
 * the input unit.
 */
export function KnownFileSizeInput({
  unit,
  ...props
}: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>> & {
  unit: FileSizeInputUnit
}): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={new FractionDigits(props.field.decimals).toFormat()}
      scale={unit}
      {...Affixes.fromField(props.field).wrapMarkers(unit.marker())}
    />
  )
}
