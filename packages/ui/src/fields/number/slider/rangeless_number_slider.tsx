/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useReportDefect } from '@usebacklit/ui-core'

import { NumberInputControl, type NumberControlProps } from '../number_input_control.tsx'

/**
 * The SDK rejects sliders with missing limits, but another server may
 * send one. Report the defect and let the user edit the number directly.
 */
export function RangelessNumberSlider(props: NumberControlProps): React.ReactElement {
  useReportDefect(
    `the slider for "${props.field.name}" requires both min and max. Using a number input.`
  )

  return <NumberInputControl {...props} />
}
