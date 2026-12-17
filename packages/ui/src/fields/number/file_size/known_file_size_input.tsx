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
 * Edits a size in bytes in a known input unit, with the label of the unit as
 * a fixed marker: the form holds 25000000, and a `megabyte` input shows 25
 * and "MB". `step` is in the input unit, and `min` and `max` are bytes.
 * The free text of the field joins the label on its own side.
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
      {...Affixes.fromField(props.field).around(unit.marker())}
    />
  )
}
