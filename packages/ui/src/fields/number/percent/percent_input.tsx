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
import { FormatMarker } from '../format_marker.ts'
import { FractionDigits } from '../fraction_digits.ts'
import { NumberControl } from '../number_control.tsx'
import { PercentScale } from './percent_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Display a ratio of 0.42 as 42%. The limits are ratios and the step is
 * in percentage points. A suffix follows the percent sign, as in "% of budget".
 */
export function PercentInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'percent' }>>
): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={new FractionDigits(props.field.decimals).toFormat()}
      scale={new PercentScale(props.field.decimals)}
      {...Affixes.fromField(props.field).wrapMarkers(
        new FormatMarker({ style: 'percent' }, 'percentSign').toMarkers()
      )}
    />
  )
}
