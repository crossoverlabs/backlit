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

import type { NumberText } from '../number_text.ts'

/**
 * A measurement with no unit, or with a name that `Intl.NumberFormat` does
 * not know, such as `kgs`. It draws as "—", and reports a defect once.
 */
export function MissingUnitValue({
  fieldName,
  text: Text,
}: {
  fieldName: string
  text: NumberText
}): React.ReactNode {
  useDefect(`a measurement in field "${fieldName}" has no unit of Intl.NumberFormat; showing "—".`)

  return <Text value={null} />
}
