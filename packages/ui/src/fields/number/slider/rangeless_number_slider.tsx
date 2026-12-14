/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useDefect } from '@usebacklit/ui-core'

import { NumberInputControl, type NumberControlProps } from '../number_input_control.tsx'

/**
 * A slider with no `min` or no `max` has no track to draw. It edits the
 * number with the number input of its format, and reports a defect once. The
 * SDK throws for such a field, so only a node that another server sends
 * reaches it.
 */
export function RangelessNumberSlider(props: NumberControlProps): React.ReactElement {
  useDefect(
    `the slider of field "${props.field.name}" has no min or no max; using a number input as fallback.`
  )

  return <NumberInputControl {...props} />
}
