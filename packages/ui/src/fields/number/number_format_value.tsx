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

import { CurrencyValue } from './currency/currency_value.tsx'
import { DurationValue } from './duration/duration_value.tsx'
import { FileSizeValue } from './file_size/file_size_value.tsx'
import { IdentifierValue } from './identifier/identifier_value.tsx'
import { IntegerValue } from './integer/integer_value.tsx'
import { PercentValue } from './percent/percent_value.tsx'
import { PlainNumberValue } from './plain/plain_number_value.tsx'
import { UnitValue } from './unit/unit_value.tsx'
import type { FieldValueProps } from '../../types.ts'

/**
 * Shows a number with the component of the format of the field. A number
 * with no format, or with a format that `ui` does not know, shows as a plain
 * number.
 */
export function NumberFormatValue({ field, value }: FieldValueProps<NumberField>): React.ReactNode {
  switch (field.format) {
    case 'integer':
      return <IntegerValue value={value} />
    case 'identifier':
      return <IdentifierValue value={value} />
    case 'percent':
      return <PercentValue field={field} value={value} />
    case 'currency':
      return <CurrencyValue field={field} value={value} />
    case 'unit':
      return <UnitValue field={field} value={value} />
    case 'fileSize':
      return <FileSizeValue field={field} value={value} />
    case 'duration':
      return <DurationValue field={field} value={value} />
    default:
      return <PlainNumberValue field={field} value={value} />
  }
}
