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
 * Convert the limits to the input unit before rendering the slider. If
 * either limit is missing, report a defect and use a number input.
 */
export function NumberSliderControl(props: NumberControlProps): React.ReactElement {
  const { field, name, disabled, scale } = props
  const min = scale.toInputLimit(field.min)
  const max = scale.toInputLimit(field.max)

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
