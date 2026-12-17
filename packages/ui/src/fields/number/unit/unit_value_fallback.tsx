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

import type { NumberDisplayComponent } from '../number_display_component.ts'

/**
 * Report the missing or unsupported unit and display a dash.
 */
export function UnitValueFallback({
  fieldName,
  numberDisplay: NumberDisplay,
}: {
  fieldName: string
  numberDisplay: NumberDisplayComponent
}): React.ReactNode {
  useReportDefect(
    `field "${fieldName}" requires a unit supported by Intl.NumberFormat. Showing "—".`
  )

  return <NumberDisplay value={null} />
}
