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
 * Report the missing or invalid currency code and display a dash.
 */
export function CurrencyValueFallback({
  fieldName,
  numberDisplay: NumberDisplay,
}: {
  fieldName: string
  numberDisplay: NumberDisplayComponent
}): React.ReactNode {
  useReportDefect(`field "${fieldName}" requires a three-letter currency code. Showing "—".`)

  return <NumberDisplay value={null} />
}
