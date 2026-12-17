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
import { NumberControl } from '../number_control.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a whole number. The input takes only whole numbers, and ignores
 * `decimals`. The free text of the field shows as fixed markers.
 */
export function IntegerInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input' }>>
): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={{ maximumFractionDigits: 0 }}
      scale={new SameUnitScale()}
      {...Affixes.fromField(props.field).around({})}
    />
  )
}
