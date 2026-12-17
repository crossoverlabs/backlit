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
 * Edits a number in the form in the variant of the field: a slider for
 * `slider`, and a number input for `input` and for a variant that `ui` does
 * not know. Each format gives its `Intl.NumberFormat` options, its scale and
 * its fixed markers. The slider uses only the scale.
 */
export function NumberControl(props: NumberControlProps): React.ReactElement {
  if (props.field.variant === 'slider') {
    return <NumberSliderControl {...props} />
  }

  return <NumberInputControl {...props} />
}
