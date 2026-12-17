/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { NumberInputControl, type NumberControlProps } from './number_input_control.tsx'
import { NumberSliderControl } from './slider/number_slider_control.tsx'

/**
 * Choose a slider for the `slider` variant and a number input otherwise.
 * Both controls use the scale supplied by the format.
 */
export function NumberControl(props: NumberControlProps): React.ReactElement {
  if (props.field.variant === 'slider') {
    return <NumberSliderControl {...props} />
  }

  return <NumberInputControl {...props} />
}
