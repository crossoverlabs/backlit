/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField, NumberPlainOptions } from '@usebacklit/protocol'

import { Affixes } from '../affixes.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Round to `decimals` places when specified. Keep the prefix and suffix
 * outside the editable value.
 */
export function PlainNumberInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input' }>>
): React.ReactElement {
  const { decimals }: NumberPlainOptions = props.field

  return (
    <NumberControl
      {...props}
      format={new FractionDigits(decimals).toFormat()}
      scale={new SameUnitScale()}
      {...Affixes.fromField(props.field).wrapMarkers({})}
    />
  )
}
