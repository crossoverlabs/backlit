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
 * Display whole IDs in monospace without grouping separators. Keep the
 * prefix visible and omit the suffix. Disable stepping because incrementing
 * an ID would select a different record.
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
