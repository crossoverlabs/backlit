/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect } from 'react'
import type { NumberField } from '@usebacklit/protocol'

import { useBacklit } from '../../../context.ts'
import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import { FileSizeInputUnit } from './file_size_input_unit.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a size in bytes in `inputUnit`, `megabyte` by default, with the
 * label of the unit as a fixed marker: the form holds 25000000, and the
 * input shows 25 and "MB". `step` is in `inputUnit`, and `min` and `max`
 * are bytes. A unit that a file size does not edit in edits in `megabyte`,
 * and reports a defect once. The free text of the field joins the label on
 * its own side.
 */
export function FileSizeInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'fileSize' }>>
): React.ReactElement {
  const { onDefect } = useBacklit()
  const { field } = props
  const fieldUnit = FileSizeInputUnit.fromField(field)
  const isUnknownUnit = fieldUnit === undefined

  useEffect(() => {
    if (isUnknownUnit) {
      onDefect({
        message: `a file size in field "${field.name}" has the input unit ${JSON.stringify(field.inputUnit)}; editing it in megabyte.`,
      })
    }
  }, [isUnknownUnit, field.name, field.inputUnit, onDefect])

  const unit = fieldUnit ?? FileSizeInputUnit.fallback(field)

  return (
    <NumberControl
      {...props}
      format={new FractionDigits(field.decimals).toFormat() ?? {}}
      scale={unit}
      {...Affixes.fromField(field).around(unit.marker())}
    />
  )
}
