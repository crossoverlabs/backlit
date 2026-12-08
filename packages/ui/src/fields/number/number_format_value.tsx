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
import type { NumberText } from './number_text.ts'
import type { FieldValueProps } from '../../types.ts'

/**
 * Shows a number with the component of the format of the field. A number
 * with no format, or with a format that `ui` does not know, shows as a plain
 * number. `text` draws the formatted number, such as `CompactNumberValue` for
 * the short form. An identifier, a file size and a duration have no short
 * form, so they ignore `text`.
 */
export function NumberFormatValue({
  field,
  value,
  text,
}: FieldValueProps<NumberField> & { text: NumberText }): React.ReactNode {
  switch (field.format) {
    case 'integer':
      return <IntegerValue field={field} value={value} text={text} />
    case 'identifier':
      return <IdentifierValue value={value} />
    case 'percent':
      return <PercentValue field={field} value={value} text={text} />
    case 'currency':
      return <CurrencyValue field={field} value={value} text={text} />
    case 'unit':
      return <UnitValue field={field} value={value} text={text} />
    case 'fileSize':
      return <FileSizeValue field={field} value={value} />
    case 'duration':
      return <DurationValue field={field} value={value} />
    default:
      return <PlainNumberValue field={field} value={value} text={text} />
  }
}
