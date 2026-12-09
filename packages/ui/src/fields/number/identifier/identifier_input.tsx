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

import { NumberControl } from '../number_control.tsx'
import { SameUnitScale } from '../same_unit_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a number that names a record. It is monospace, with no group
 * separators, and takes only whole numbers. It has no step buttons, because
 * going from 104213 to 104214 is another record. The arrow keys do not step it.
 * The prefix of the field, such as "#", shows as a fixed marker before the
 * value, as in the chip of the value. An identifier has no suffix.
 */
export function IdentifierInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'identifier' }>>
): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={{ useGrouping: false, maximumFractionDigits: 0 }}
      scale={new SameUnitScale()}
      steppers={false}
      monospace
      prefix={props.field.prefix}
    />
  )
}
