/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import type { NumberControlProps } from '../number_input_control.tsx'
import { RangedNumberSlider } from './ranged_number_slider.tsx'
import { RangelessNumberSlider } from './rangeless_number_slider.tsx'

/**
 * Edits a number in the form with a slider between `min` and `max` of the
 * field, in the unit of the input of the format. A field with no `min` or no
 * `max` has no track to draw, so it edits with the number input, and reports
 * a defect.
 */
export function NumberSliderControl(props: NumberControlProps): React.ReactElement {
  const { field, name, disabled, scale } = props
  const min = scale.toLimit(field.min)
  const max = scale.toLimit(field.max)

  if (min === undefined || max === undefined) {
    return <RangelessNumberSlider {...props} />
  }

  return (
    <RangedNumberSlider
      field={field}
      name={name}
      disabled={disabled}
      scale={scale}
      min={min}
      max={max}
    />
  )
}
