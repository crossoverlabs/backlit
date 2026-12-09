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
import { PercentScale } from './percent_scale.ts'
import type { FieldInputProps } from '../../../types.ts'

/**
 * Edits a share of a whole in percent units, with a fixed "%" after the
 * value: the form holds `0.42`, and the input shows 42. `min` and `max` are
 * ratios, as the value is, and `step` is in percent units. The suffix of the
 * field follows the "%": "% of budget".
 */
export function PercentInput(
  props: FieldInputProps<Extract<NumberField, { role: 'input'; format: 'percent' }>>
): React.ReactElement {
  return (
    <NumberControl
      {...props}
      format={new FractionDigits(props.field.decimals).toFormat() ?? {}}
      scale={new PercentScale(props.field.decimals)}
      {...Affixes.fromField(props.field).around({ suffix: '%' })}
    />
  )
}
