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
 *
 * `prefix` and `suffix` are the free text around the value. The caller
 * chooses them: a value gives `field.prefix` and `field.suffix`, and the
 * count of a bar gives the prefix to the value and the suffix to `max`. An
 * identifier takes only the prefix, inside its chip.
 */
export function NumberFormatValue({
  field,
  value,
  text,
  prefix,
  suffix,
}: FieldValueProps<NumberField> & {
  text: NumberText
  prefix?: string | undefined
  suffix?: string | undefined
}): React.ReactNode {
  const affixes = { prefix, suffix }

  switch (field.format) {
    case 'integer':
      return <IntegerValue field={field} value={value} text={text} {...affixes} />
    case 'identifier':
      return <IdentifierValue value={value} prefix={prefix} />
    case 'percent':
      return <PercentValue field={field} value={value} text={text} {...affixes} />
    case 'currency':
      return <CurrencyValue field={field} value={value} text={text} {...affixes} />
    case 'unit':
      return <UnitValue field={field} value={value} text={text} {...affixes} />
    case 'fileSize':
      return <FileSizeValue field={field} value={value} {...affixes} />
    case 'duration':
      return <DurationValue field={field} value={value} {...affixes} />
    default:
      return <PlainNumberValue field={field} value={value} text={text} {...affixes} />
  }
}
