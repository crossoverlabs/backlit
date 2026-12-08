/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import type { NumberField } from '@usebacklit/protocol'
import { NumberValue } from '@usebacklit/design-system'

import { FractionDigits } from '../fraction_digits.ts'
import type { FieldValueProps } from '../../../types.ts'

/** A number with no format. With no `decimals`, it shows up to 3 fraction digits. */
export function PlainNumberValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  return (
    <NumberValue
      value={typeof value === 'number' ? value : null}
      format={new FractionDigits(field.decimals).toFormat()}
    />
  )
}
