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

/** An amount with no currency code of three letters. It draws as "—", and reports a defect once. */
export function MissingCurrencyValue({
  fieldName,
  text: Text,
}: {
  fieldName: string
  text: NumberText
}): React.ReactNode {
  useDefect(`money in field "${fieldName}" has no currency code of three letters; showing "—".`)

  return <Text value={null} />
}
