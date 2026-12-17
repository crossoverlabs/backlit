/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { PlainText } from './plain_text.ts'
import type { FieldValueProps } from '../../types.ts'

/** Shows a value that no component of its kind and role draws, as plain text. */
export function FallbackValue({ value }: FieldValueProps): React.ReactNode {
  return new PlainText(value).toString()
}
